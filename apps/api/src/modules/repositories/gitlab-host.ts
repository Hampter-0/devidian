import type { PullState, RepoChecks } from "@devidian/shared";
import { z } from "zod";
import type { SafeRequest, SafeResponse } from "../../network/safe-request.js";
import {
  dateOrNull,
  RepoHostError,
  type HostPull,
  type HostRepository,
  type RepoHost,
} from "./repo-host.js";

export type AskHost = (request: SafeRequest) => Promise<SafeResponse>;

export interface GitlabPlace {
  // Where GitLab is, such as https://gitlab.com.
  host: string;
  // The number of the project, or its path.
  project: string;
  token: string;
}

export interface GitlabHost extends RepoHost {
  repository: () => Promise<HostRepository>;
  // Asks GitLab to tell this server about changes; undefined when the token may not do that.
  addHook: (url: string, secret: string) => Promise<number | undefined>;
  removeHook: (id: number) => Promise<void>;
}

const date = z.iso.datetime({ offset: true });

const projectSchema = z.object({
  id: z.number(),
  path_with_namespace: z.string(),
  web_url: z.string(),
  default_branch: z.string().nullish(),
});

const commitSchema = z.object({
  id: z.string(),
  title: z.string(),
  author_name: z.string(),
  committed_date: date,
  web_url: z.string(),
});

const branchesSchema = z.array(
  z.object({ name: z.string(), web_url: z.string(), commit: commitSchema }),
);

const mergeRequestSchema = z.object({
  iid: z.number(),
  title: z.string(),
  web_url: z.string(),
  state: z.enum(["opened", "closed", "locked", "merged"]),
  draft: z.boolean().default(false),
  source_branch: z.string(),
  target_branch: z.string(),
  source_project_id: z.number().nullable(),
  target_project_id: z.number(),
  sha: z.string().nullable(),
  author: z
    .object({ id: z.number(), name: z.string(), avatar_url: z.string().nullable() })
    .nullable(),
  merge_user: z.object({ id: z.number() }).nullish(),
  created_at: date,
  merged_at: date.nullable(),
  updated_at: date,
});

const pipelinesSchema = z.array(z.object({ sha: z.string(), ref: z.string(), status: z.string() }));

const MOST_ASKED = 20;
const FAILED = ["failed", "canceled", "canceling"];

export function checksOfPipeline(status: string | undefined): RepoChecks | null {
  if (status === undefined || status === "skipped") {
    return null;
  }
  if (status === "success") {
    return "passed";
  }
  if (FAILED.includes(status)) {
    return "failed";
  }
  return "running";
}

function stateOf({ state, draft }: z.infer<typeof mergeRequestSchema>): PullState {
  if (state === "merged" || state === "closed") {
    return state;
  }
  if (draft) {
    return "draft";
  }
  return "open";
}

function problemFor(status: number) {
  if (status === 401) {
    return "GitLab doesn't take the access token. It may have run out.";
  }
  if (status === 403) {
    return "The access token may not read this project. It needs the read_api scope.";
  }
  if (status === 404) {
    return "GitLab can't find this project with this access token";
  }
  return `GitLab answered with ${status.toString()}`;
}

export function createGitlabHost(ask: AskHost, { host, project, token }: GitlabPlace): GitlabHost {
  const base = `${host}/api/v4/projects/${encodeURIComponent(project)}`;
  const headers = { "private-token": token, accept: "application/json" };

  const get = (path: string) => ask({ method: "GET", url: `${base}${path}`, headers });

  function parsed<T>(schema: z.ZodType<T>, { status, text }: SafeResponse): T {
    if (status !== 200) {
      throw new RepoHostError(problemFor(status));
    }
    let answer: unknown;
    try {
      answer = JSON.parse(text);
    } catch {
      throw new RepoHostError("This address doesn't answer like GitLab does");
    }
    return schema.parse(answer);
  }

  async function read<T>(schema: z.ZodType<T>, path: string): Promise<T> {
    return parsed(schema, await get(path));
  }

  // A project can have its code, merge requests or pipelines turned off.
  async function readIfThere<T>(schema: z.ZodType<T[]>, path: string): Promise<T[]> {
    const answer = await get(path);
    if (answer.status === 403 || answer.status === 404) {
      return [];
    }
    return parsed(schema, answer);
  }

  async function repository(): Promise<HostRepository> {
    const found = await read(projectSchema, "");
    return {
      externalId: found.id.toString(),
      path: found.path_with_namespace,
      url: found.web_url,
      defaultBranch: found.default_branch ?? null,
    };
  }

  return {
    repository,
    snapshot: async () => {
      const [about, branches, requests, pipelines] = await Promise.all([
        repository(),
        readIfThere(branchesSchema, "/repository/branches?per_page=100&sort=updated_desc"),
        readIfThere(
          z.array(mergeRequestSchema),
          "/merge_requests?state=all&order_by=updated_at&per_page=60",
        ),
        readIfThere(pipelinesSchema, "/pipelines?per_page=100"),
      ]);

      const running = new Map<number, string>();
      for (const { iid, sha } of requests) {
        const own = `refs/merge-requests/${iid.toString()}/`;
        const last = pipelines.find((one) => one.sha === sha || one.ref.startsWith(own));
        if (last) {
          running.set(iid, last.status);
        }
      }
      // Those that ran longer ago than the last pipelines of the project.
      const others = requests.filter(({ iid, state }) => state === "opened" && !running.has(iid));
      await Promise.all(
        others.slice(0, MOST_ASKED).map(async ({ iid }) => {
          const path = `/merge_requests/${iid.toString()}/pipelines?per_page=1`;
          const [last] = await readIfThere(pipelinesSchema, path);
          if (last) {
            running.set(iid, last.status);
          }
        }),
      );

      function toPull(request: z.infer<typeof mergeRequestSchema>): HostPull {
        const { author } = request;
        return {
          number: request.iid,
          title: request.title,
          url: request.web_url,
          state: stateOf(request),
          branch: request.source_branch,
          target: request.target_branch,
          fromOutside: request.source_project_id !== request.target_project_id,
          author: author && { name: author.name, image: author.avatar_url },
          accountIds: {
            opened: author?.id.toString() ?? null,
            merged: request.merge_user?.id.toString() ?? null,
          },
          checks: checksOfPipeline(running.get(request.iid)),
          review: null,
          createdAt: new Date(request.created_at),
          mergedAt: dateOrNull(request.merged_at),
          updatedAt: new Date(request.updated_at),
        };
      }

      return {
        ...about,
        branches: branches.map(({ name, web_url, commit }) => ({
          name,
          url: web_url,
          checks: checksOfPipeline(pipelines.find(({ sha }) => sha === commit.id)?.status),
          title: commit.title,
          author: commit.author_name,
          committedAt: new Date(commit.committed_date),
        })),
        pulls: requests.map(toPull),
      };
    },
    commits: async (branch) => {
      const path = `/repository/commits?per_page=50&ref_name=${encodeURIComponent(branch)}`;
      const commits = await read(z.array(commitSchema), path);
      return commits.map(({ id, title, web_url, author_name, committed_date }) => ({
        sha: id,
        title,
        url: web_url,
        author: author_name,
        committedAt: new Date(committed_date).toISOString(),
      }));
    },
    addHook: async (url, secret) => {
      const events = { push_events: true, merge_requests_events: true, pipeline_events: true };
      const body = JSON.stringify({ url, token: secret, ...events });
      const { status, text } = await ask({ method: "POST", url: `${base}/hooks`, headers, body });
      if (status !== 201) {
        return undefined;
      }
      return z.object({ id: z.number() }).parse(JSON.parse(text)).id;
    },
    removeHook: async (id) => {
      await ask({ method: "DELETE", url: `${base}/hooks/${id.toString()}`, headers });
    },
  };
}
