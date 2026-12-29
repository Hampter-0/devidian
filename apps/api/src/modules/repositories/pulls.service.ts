import type {
  CreateBranchInput,
  CreatedBranch,
  MergePullInput,
  PullPage,
  ReviewPullInput,
  SessionUser,
} from "@devidian/shared";
import type { CodeAccountsService } from "./code-accounts.service.js";
import { explained, RepositoryProblem } from "./explained.js";
import { createGithubPerson } from "./github-person.js";
import { createGithubPulls } from "./github-pulls.js";
import type { AskHost } from "./gitlab-host.js";
import { createGitlabPerson } from "./gitlab-person.js";
import { createGitlabPulls } from "./gitlab-pulls.js";
import { SignInAgainError, type PullHost } from "./pull-host.js";
import type { RepoSync } from "./repo-sync.js";
import type { RepositoriesRepository, RepositoryRow } from "./repositories.repository.js";
import { toPull, type RepositoriesService } from "./repositories.service.js";

export type PullDeed =
  | { kind: "comment"; body: string }
  | { kind: "reply"; threadId: string; body: string }
  | { kind: "resolve"; threadId: string; resolved: boolean }
  | ({ kind: "review" } & ReviewPullInput)
  | ({ kind: "merge" } & MergePullInput);

// Undefined and false mean not found.
export interface PullsService {
  page: (actor: SessionUser, id: string, number: number) => Promise<PullPage | undefined>;
  act: (actor: SessionUser, id: string, number: number, deed: PullDeed) => Promise<boolean>;
  createBranch: (
    actor: SessionUser,
    id: string,
    input: CreateBranchInput,
  ) => Promise<CreatedBranch | undefined>;
  connectGitlab: (actor: SessionUser, id: string, token: string) => Promise<boolean>;
}

interface PullsParts {
  repositories: Pick<RepositoriesRepository, "pullsByNumber">;
  open: RepositoriesService["open"];
  accounts: Pick<CodeAccountsService, "tokenOf" | "connectGitlab">;
  sync: Pick<RepoSync, "again">;
  ask: AskHost;
}

const NO_ACCOUNT = "Connect your own account first";

function perform(host: PullHost, number: number, deed: PullDeed) {
  switch (deed.kind) {
    case "comment":
      return host.comment(number, deed.body);
    case "reply":
      return host.reply(number, deed.threadId, deed.body);
    case "resolve":
      return host.resolve(number, deed.threadId, deed.resolved);
    case "review":
      return host.review(number, deed);
    case "merge":
      return host.merge(number, deed);
  }
}

// Everything here goes with the person's own account, so nobody sees code or merges something in
// Devidian that they couldn't on GitHub or GitLab.
export function createPullsService(parts: PullsParts): PullsService {
  const { repositories, open, accounts, sync, ask } = parts;

  async function hostFor(actor: SessionUser, row: RepositoryRow): Promise<PullHost | undefined> {
    const token = await accounts.tokenOf(actor, row.provider, row.host);
    if (!token) {
      return undefined;
    }
    if (row.provider === "gitlab") {
      return createGitlabPulls(createGitlabPerson(ask, row.host, token), row.externalId);
    }
    return createGithubPulls(createGithubPerson(token), { id: row.externalId, path: row.path });
  }

  async function asPerson<T>(
    actor: SessionUser,
    row: RepositoryRow,
    work: (host: PullHost) => Promise<T>,
  ) {
    const host = await hostFor(actor, row);
    if (!host) {
      throw new RepositoryProblem(NO_ACCOUNT, 403);
    }
    try {
      return await explained(() => work(host));
    } catch (error) {
      if (error instanceof SignInAgainError) {
        throw new RepositoryProblem(NO_ACCOUNT, 403);
      }
      throw error;
    }
  }

  async function detailsFor(actor: SessionUser, row: RepositoryRow, number: number) {
    const host = await hostFor(actor, row);
    if (!host) {
      return null;
    }
    try {
      return await explained(() => host.details(number));
    } catch (error) {
      if (error instanceof SignInAgainError) {
        return null;
      }
      throw error;
    }
  }

  async function find(actor: SessionUser, id: string, number: number) {
    const row = await open(actor, id);
    const [pull] = (row && (await repositories.pullsByNumber(id, [number]))) ?? [];
    return row && pull && { row, pull };
  }

  return {
    page: async (actor, id, number) => {
      const found = await find(actor, id, number);
      if (!found) {
        return undefined;
      }
      const { row, pull } = found;
      const { provider, path, host } = row;
      return {
        repository: { id, provider, path, host },
        pull: toPull(pull),
        details: await detailsFor(actor, row, number),
      };
    },
    act: async (actor, id, number, deed) => {
      const found = await find(actor, id, number);
      if (!found) {
        return false;
      }
      await asPerson(actor, found.row, (host) => perform(host, number, deed));
      if (deed.kind === "merge" || deed.kind === "review") {
        await sync.again(found.row);
      }
      return true;
    },
    createBranch: async (actor, id, input) => {
      const row = await open(actor, id);
      if (!row) {
        return undefined;
      }
      const made = await asPerson(actor, row, (host) => host.createBranch(input));
      await sync.again(row);
      return made;
    },
    connectGitlab: async (actor, id, token) => {
      const row = await open(actor, id);
      if (row?.provider !== "gitlab") {
        return false;
      }
      await explained(() => accounts.connectGitlab(actor, row.host, token));
      return true;
    },
  };
}
