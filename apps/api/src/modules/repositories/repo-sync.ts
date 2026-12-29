import { PrivateAddressError } from "../../network/public-address.js";
import type { LiveHub } from "../live/live-hub.js";
import type { GithubAppRepository } from "./github-app.repository.js";
import { RepoHostError, type HostSnapshot } from "./repo-host.js";
import type { RepoHosts } from "./repo-hosts.js";
import type { RepositoriesRepository, RepositoryRow } from "./repositories.repository.js";
import { newsIn, type TaskMoves } from "./task-moves.js";
import { taskNumbersIn } from "./task-refs.js";

export interface RepoSync {
  // Reads those that are due.
  run: () => Promise<void>;
  // Gives what went wrong, if anything did.
  sync: (row: RepositoryRow) => Promise<string | null>;
  // After something was changed there: what is being read now may be from before that.
  again: (row: RepositoryRow) => Promise<string | null>;
}

interface SyncParts {
  repositories: RepositoriesRepository;
  apps: Pick<GithubAppRepository, "find">;
  hosts: Pick<RepoHosts, "of">;
  moves: TaskMoves;
  hub: Pick<LiveHub, "changed">;
  onError: (error: unknown) => void;
}

const MINUTE = 60 * 1000;
// Also those that tell about changes themselves, in case one got lost.
const HOOKED_EVERY = 15 * MINUTE;
const OTHERS_EVERY = 2 * MINUTE;

export function createRepoSync(parts: SyncParts): RepoSync {
  const { repositories, apps, hosts, moves, hub, onError } = parts;
  const last = new Map<string, string>();
  const busy = new Map<string, Promise<string | null>>();

  function problemOf(error: unknown) {
    if (error instanceof RepoHostError || error instanceof PrivateAddressError) {
      return error.message;
    }
    onError(error);
    return "Could not read the repository. It is tried again in a few minutes.";
  }

  async function store(row: RepositoryRow, found: HostSnapshot) {
    const { branches, pulls, path, url, defaultBranch } = found;
    const texts = [
      ...branches.map(({ name }) => name),
      ...pulls.flatMap(({ branch, title }) => [branch, title]),
    ];
    const key = row.projectKey;
    const existing = await repositories.taskIds(row.projectId, taskNumbersIn(key, ...texts));

    function tasksIn(...about: string[]) {
      return taskNumbersIn(key, ...about)
        .filter((number) => existing.has(number))
        .map((number) => `${key}-${number.toString()}`);
    }

    await repositories.save(row.id, {
      about: { path, url, defaultBranch, syncedAt: new Date(), problem: null },
      branches: branches.map((branch) => ({
        ...branch,
        repositoryId: row.id,
        tasks: tasksIn(branch.name),
      })),
      pulls: pulls.map(({ accountIds: _ids, mergedAt: _at, ...pull }) => ({
        ...pull,
        repositoryId: row.id,
        tasks: tasksIn(pull.branch, pull.title),
      })),
    });
  }

  // Gives the tasks something happened to, or nothing when it is all still the same.
  async function read(row: RepositoryRow) {
    const found = await (await hosts.of(row)).snapshot();
    const looks = JSON.stringify(found);
    if (row.syncedAt && !row.problem && last.get(row.id) === looks) {
      return undefined;
    }
    const numbers = found.pulls.map(({ number }) => number);
    const [branches, pulls] = await Promise.all([
      repositories.branches([row.id]),
      repositories.pullsByNumber(row.id, numbers),
    ]);
    await store(row, found);
    last.set(row.id, looks);
    if (!row.syncedAt) {
      return [];
    }
    const known = {
      branches: new Set(branches.map(({ name }) => name)),
      pulls: new Map(pulls.map((pull) => [pull.number, pull])),
    };
    try {
      return await moves(row, newsIn(row, known, found));
    } catch (error) {
      onError(error);
      return [];
    }
  }

  async function attempt(id: string) {
    // As it is now, not as it was when it got in line.
    const row = await repositories.find(id);
    if (!row) {
      return null;
    }
    await repositories.update(id, { triedAt: new Date() });
    try {
      const taskIds = await read(row);
      if (taskIds) {
        hub.changed([`project:${row.projectKey}`, "tasks"], { taskIds });
      }
      return null;
    } catch (error) {
      const problem = problemOf(error);
      await repositories.update(id, { problem });
      if (problem !== row.problem) {
        hub.changed([`project:${row.projectKey}`], {});
      }
      return problem;
    }
  }

  function sync({ id }: RepositoryRow) {
    const running = busy.get(id);
    if (running) {
      return running;
    }
    const started = attempt(id).finally(() => busy.delete(id));
    busy.set(id, started);
    return started;
  }

  return {
    sync,
    again: async (row) => {
      await busy.get(row.id);
      return sync(row);
    },
    run: async () => {
      const now = Date.now();
      const app = await apps.find();
      const before = { hooked: new Date(now - HOOKED_EVERY), others: new Date(now - OTHERS_EVERY) };
      for (const row of await repositories.due(before, typeof app?.webhookSecret === "string")) {
        await sync(row);
      }
    },
  };
}
