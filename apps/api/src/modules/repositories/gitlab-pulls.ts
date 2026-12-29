import { parsePatch, patchLineAt, type PullFile, type ReviewPullInput } from "@devidian/shared";
import { z } from "zod";
import type { GitlabPerson } from "./gitlab-person.js";
import {
  approvalsSchema,
  diffsSchema,
  discussionsSchema,
  jobsSchema,
  mergeFrom,
  placeSchema,
  remarksFrom,
  requestSchema,
  threadsFrom,
  toChecks,
  toFile,
} from "./gitlab-pull-parts.js";
import { FILES_SHOWN, NEWER_COMMITS, withoutHtmlComments, type PullHost } from "./pull-host.js";
import { RepoHostError } from "./repo-host.js";

const PAGE = 100;
const NO_APPROVALS: z.infer<typeof approvalsSchema> = { approved_by: [] };

const pipelinesSchema = z.array(z.object({ id: z.number() }));
const branchSchema = z.object({ name: z.string(), web_url: z.string() });

export function createGitlabPulls(person: GitlabPerson, project: string): PullHost {
  const base = `/projects/${encodeURIComponent(project)}`;
  const pathOf = (number: number) => `${base}/merge_requests/${number.toString()}`;

  async function files(number: number) {
    const found: PullFile[] = [];
    for (let page = 1; found.length < FILES_SHOWN; page += 1) {
      const query = `per_page=${PAGE.toString()}&page=${page.toString()}`;
      const answer = diffsSchema.parse(
        await person.call("GET", `${pathOf(number)}/diffs?${query}`),
      );
      found.push(...answer.map(toFile));
      if (answer.length < PAGE) {
        return { files: found, hasMoreFiles: false };
      }
    }
    return { files: found, hasMoreFiles: true };
  }

  async function checks(number: number) {
    const pipelines = await person.callIfThere(`${pathOf(number)}/pipelines?per_page=1`);
    const last = pipelinesSchema.safeParse(pipelines).data?.[0];
    if (!last) {
      return [];
    }
    const jobs = await person.callIfThere(
      `${base}/pipelines/${last.id.toString()}/jobs?per_page=100`,
    );
    return toChecks(jobsSchema.safeParse(jobs).data ?? []);
  }

  const read = async (number: number) =>
    requestSchema.parse(await person.call("GET", pathOf(number)));

  // GitLab wants to know where a line is on both sides.
  function positionsFor(comments: ReviewPullInput["comments"], changed: PullFile[]) {
    return comments.map(({ path, side, line, body }) => {
      const file = changed.find((one) => one.path === path);
      const found = patchLineAt(parsePatch(file?.patch ?? ""), side, line);
      if (!file || !found) {
        throw new RepoHostError(`Line ${line.toString()} of ${path} isn't part of the changes`);
      }
      const at: Record<string, string | number> = {
        new_path: path,
        old_path: file.oldPath ?? path,
      };
      if (found.newLine !== null) {
        at.new_line = found.newLine;
      }
      if (found.oldLine !== null) {
        at.old_line = found.oldLine;
      }
      return { body, at };
    });
  }

  async function commentOnLines(number: number, input: ReviewPullInput) {
    const { diff_refs: refs } = await read(number);
    const places = positionsFor(input.comments, (await files(number)).files);
    for (const { body, at } of places) {
      const position = { position_type: "text", ...refs, ...at };
      await person.call("POST", `${pathOf(number)}/discussions`, { body, position });
    }
  }

  return {
    details: async (number) => {
      const [request, place, approvals, discussions, changed, jobs] = await Promise.all([
        read(number),
        person.call("GET", base),
        person.callIfThere(`${pathOf(number)}/approvals`),
        person.call("GET", `${pathOf(number)}/discussions?per_page=100`),
        files(number),
        checks(number),
      ]);
      const given = approvalsSchema.safeParse(approvals).data ?? NO_APPROVALS;
      const said = discussionsSchema.parse(discussions);
      const headSha = request.sha ?? "";
      return {
        ...changed,
        body: withoutHtmlComments(request.description ?? ""),
        headSha,
        checks: jobs,
        remarks: remarksFrom(said, given, request.updated_at),
        threads: threadsFrom(said, headSha),
        canApprove: request.state === "opened" && given.user_can_approve === true,
        // Its API doesn't have this.
        canRequestChanges: false,
        merge: mergeFrom(request, placeSchema.parse(place)),
      };
    },
    comment: async (number, body) => {
      await person.call("POST", `${pathOf(number)}/notes`, { body });
    },
    review: async (number, input) => {
      const { sha } = await read(number);
      if (sha !== input.headSha) {
        throw new RepoHostError(NEWER_COMMITS);
      }
      if (input.verdict === "request_changes") {
        throw new RepoHostError("Ask for changes with a comment, or on GitLab itself");
      }
      if (input.comments.length > 0) {
        await commentOnLines(number, input);
      }
      if (input.body) {
        await person.call("POST", `${pathOf(number)}/notes`, { body: input.body });
      }
      if (input.verdict === "approve") {
        await person.call("POST", `${pathOf(number)}/approve`, { sha });
      }
    },
    reply: async (number, threadId, body) => {
      const thread = `${pathOf(number)}/discussions/${encodeURIComponent(threadId)}`;
      await person.call("POST", `${thread}/notes`, { body });
    },
    resolve: async (number, threadId, resolved) => {
      const thread = `${pathOf(number)}/discussions/${encodeURIComponent(threadId)}`;
      await person.call("PUT", thread, { resolved });
    },
    merge: async (number, { method, headSha, deletesBranch }) => {
      const { sha } = await read(number);
      if (sha !== headSha) {
        throw new RepoHostError(NEWER_COMMITS);
      }
      await person.call("PUT", `${pathOf(number)}/merge`, {
        sha,
        squash: method === "squash",
        should_remove_source_branch: deletesBranch,
      });
    },
    createBranch: async ({ name, from }) => {
      const answer = await person.call("POST", `${base}/repository/branches`, {
        branch: name,
        ref: from,
      });
      const { name: made, web_url: url } = branchSchema.parse(answer);
      return { name: made, url };
    },
  };
}
