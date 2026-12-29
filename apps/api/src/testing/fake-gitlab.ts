import type { SafeRequest } from "../network/safe-request.js";
import { answerJohn, JOHNS_TOKEN } from "./fake-gitlab-person.js";

export const GITLAB_TOKEN = "glpat-hampter";
const PROJECT = "https://gitlab.example.com/hampter/seeds";
const HEAD = "a1b2c3";

interface MergeRequest {
  title?: string;
  branch: string;
  state?: "opened" | "closed" | "merged";
  draft?: boolean;
  outside?: boolean;
  created?: string;
}

function commit(title: string) {
  return {
    id: HEAD,
    title,
    author_name: "Jane Doe",
    committed_date: "2026-12-01T10:00:00.000+01:00",
    web_url: `${PROJECT}/-/commit/${HEAD}`,
  };
}

// A project on GitLab that tests can change, with what was asked of it.
export function fakeGitlab() {
  const project = {
    branches: ["main"],
    requests: new Map<number, MergeRequest>(),
    pipeline: "success",
    asked: [] as SafeRequest[],
    // Answers everything with this instead.
    down: null as number | null,
  };

  function requestJson([iid, request]: [number, MergeRequest]) {
    const now = new Date().toISOString();
    const { branch, state = "opened", draft = false, outside = false, created = now } = request;
    let mergedAt: string | null = null;
    if (state === "merged") {
      mergedAt = now;
    }
    let source = 7;
    if (outside) {
      source = 8;
    }
    return {
      iid,
      title: request.title ?? branch,
      web_url: `${PROJECT}/-/merge_requests/${iid.toString()}`,
      state,
      draft,
      source_branch: branch,
      target_branch: "main",
      source_project_id: source,
      target_project_id: 7,
      sha: HEAD,
      author: { id: 1, name: "Jane Doe", avatar_url: null },
      created_at: created,
      updated_at: now,
      merged_at: mergedAt,
    };
  }

  function answerTo(path: string) {
    if (path === "/") {
      return {
        id: 7,
        path_with_namespace: "hampter/seeds",
        web_url: PROJECT,
        default_branch: "main",
      };
    }
    if (path === "/repository/branches") {
      return project.branches.map((name) => ({
        name,
        web_url: `${PROJECT}/-/tree/${name}`,
        commit: commit(`Work on ${name}`),
      }));
    }
    if (path === "/merge_requests") {
      return [...project.requests].map(requestJson);
    }
    if (path === "/pipelines") {
      return [{ sha: HEAD, ref: "main", status: project.pipeline }];
    }
    if (path === "/repository/commits") {
      return [commit("Buy seeds")];
    }
    return undefined;
  }

  function ask(request: SafeRequest) {
    project.asked.push(request);
    const path = new URL(request.url).pathname.replace(/^\/api\/v4\/projects\/[^/]+/, "") || "/";
    const answer = answerTo(path);
    if (project.down) {
      return Promise.resolve({ status: project.down, text: "" });
    }
    if (request.headers?.["private-token"] === JOHNS_TOKEN) {
      return Promise.resolve(answerJohn(request));
    }
    if (request.headers?.["private-token"] !== GITLAB_TOKEN) {
      return Promise.resolve({ status: 401, text: "" });
    }
    if (request.method === "POST" && path === "/hooks") {
      return Promise.resolve({ status: 201, text: JSON.stringify({ id: 5 }) });
    }
    if (request.method === "DELETE") {
      return Promise.resolve({ status: 204, text: "" });
    }
    if (!answer) {
      return Promise.resolve({ status: 404, text: "" });
    }
    return Promise.resolve({ status: 200, text: JSON.stringify(answer) });
  }

  return { project, ask };
}
