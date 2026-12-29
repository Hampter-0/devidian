import type { PatchSide, PullFile, ReviewPullInput } from "@devidian/shared";
import { z } from "zod";
import type { GithubPerson } from "./github-person.js";
import { pullDetailsFrom } from "./github-pull-parts.js";
import {
  PULL_QUERY,
  pullAnswerSchema,
  REOPEN_MUTATION,
  REPLY_MUTATION,
  RESOLVE_MUTATION,
} from "./github-pull-query.js";
import { encodedPath, FILES_SHOWN, NEWER_COMMITS, type PullHost } from "./pull-host.js";
import { RepoHostError } from "./repo-host.js";

const PAGE = 100;

const filesSchema = z.array(
  z.object({
    filename: z.string(),
    previous_filename: z.string().optional(),
    status: z.string(),
    additions: z.number(),
    deletions: z.number(),
    patch: z.string().optional(),
  }),
);
const refSchema = z.object({ object: z.object({ sha: z.string() }) });
const endsSchema = z.object({
  head: z.object({
    ref: z.string(),
    sha: z.string(),
    // Gone when someone deleted their copy.
    repo: z.object({ id: z.number() }).nullable(),
  }),
  base: z.object({ repo: z.object({ id: z.number(), default_branch: z.string() }) }),
});

const EVENTS: Record<ReviewPullInput["verdict"], string> = {
  approve: "APPROVE",
  request_changes: "REQUEST_CHANGES",
  comment: "COMMENT",
};
const SIDES: Record<PatchSide, string> = { old: "LEFT", new: "RIGHT" };
const CHANGES: Record<string, PullFile["change"]> = {
  added: "added",
  copied: "added",
  removed: "removed",
  renamed: "renamed",
};

function toFile(file: z.infer<typeof filesSchema>[number]): PullFile {
  return {
    path: file.filename,
    oldPath: file.previous_filename ?? null,
    change: CHANGES[file.status] ?? "changed",
    additions: file.additions,
    deletions: file.deletions,
    patch: file.patch ?? null,
  };
}

interface GithubPlace {
  id: string;
  path: string;
}

export function createGithubPulls(person: GithubPerson, { id, path }: GithubPlace): PullHost {
  const repository = `/repos/${encodedPath(path)}`;
  const pullPath = (number: number) => `${repository}/pulls/${number.toString()}`;

  async function files(number: number) {
    const found: PullFile[] = [];
    for (let page = 1; found.length < FILES_SHOWN; page += 1) {
      const query = `per_page=${PAGE.toString()}&page=${page.toString()}`;
      const answer = filesSchema.parse(
        await person.ask("GET", `${pullPath(number)}/files?${query}`),
      );
      found.push(...answer.map(toFile));
      if (answer.length < PAGE) {
        return { files: found, hasMoreFiles: false };
      }
    }
    return { files: found, hasMoreFiles: true };
  }

  return {
    details: async (number) => {
      const [answer, changed] = await Promise.all([
        person.query(PULL_QUERY, { id, number }),
        files(number),
      ]);
      const { node } = pullAnswerSchema.parse(answer);
      if (!node?.pullRequest) {
        throw new RepoHostError("Your account on GitHub can't see this pull request");
      }
      return { ...pullDetailsFrom(node, node.pullRequest), ...changed };
    },
    comment: async (number, body) => {
      await person.ask("POST", `${repository}/issues/${number.toString()}/comments`, { body });
    },
    review: async (number, { verdict, headSha, body, comments }) => {
      await person.ask("POST", `${pullPath(number)}/reviews`, {
        commit_id: headSha,
        event: EVENTS[verdict],
        body,
        comments: comments.map(({ side, ...comment }) => ({ ...comment, side: SIDES[side] })),
      });
    },
    reply: async (_number, threadId, body) => {
      await person.query(REPLY_MUTATION, { threadId, body });
    },
    resolve: async (_number, threadId, resolved) => {
      if (resolved) {
        await person.query(RESOLVE_MUTATION, { threadId });
        return;
      }
      await person.query(REOPEN_MUTATION, { threadId });
    },
    merge: async (number, { method, headSha, deletesBranch }) => {
      const { head, base } = endsSchema.parse(await person.ask("GET", pullPath(number)));
      if (head.sha !== headSha) {
        throw new RepoHostError(NEWER_COMMITS);
      }
      const input = { merge_method: method, sha: headSha };
      await person.ask("PUT", `${pullPath(number)}/merge`, input);
      // A copy can have a branch with the same name as one here.
      const isHere = head.repo?.id === base.repo.id && head.ref !== base.repo.default_branch;
      if (!deletesBranch || !isHere) {
        return;
      }
      try {
        await person.ask("DELETE", `${repository}/git/refs/heads/${encodedPath(head.ref)}`);
      } catch {
        // It is merged, and the branch may be gone already or protected.
      }
    },
    createBranch: async ({ name, from }) => {
      const start = `${repository}/git/ref/heads/${encodedPath(from)}`;
      const { object } = refSchema.parse(await person.ask("GET", start));
      const ref = { ref: `refs/heads/${name}`, sha: object.sha };
      await person.ask("POST", `${repository}/git/refs`, ref);
      return { name, url: `https://github.com/${encodedPath(path)}/tree/${encodedPath(name)}` };
    },
  };
}
