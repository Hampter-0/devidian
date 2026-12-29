import type { SessionUser, UpdateTaskInput } from "@devidian/shared";
import type { StoriesRepository } from "../tasks/stories.repository.js";
import type { TasksService } from "../tasks/tasks.service.js";
import type { HostPull, HostSnapshot } from "./repo-host.js";
import type { PullRow, RepositoriesRepository, RepositoryRow } from "./repositories.repository.js";
import { taskNumbersIn } from "./task-refs.js";

type News = "started" | "opened" | "merged";

export interface TaskNews {
  kind: News;
  number: number;
  pull?: HostPull;
}

export interface KnownCode {
  branches: Set<string>;
  pulls: Map<number, PullRow>;
}

// What is new for the tasks since it was read the last time. A pull request from before the
// repository was connected isn't news, even when someone comments on it now.
export function newsIn(row: RepositoryRow, known: KnownCode, found: HostSnapshot): TaskNews[] {
  const { projectKey: key, createdAt } = row;
  const news: TaskNews[] = [];
  const withPull = new Set(found.pulls.map(({ branch }) => branch));
  for (const { name } of found.branches) {
    if (!known.branches.has(name) && !withPull.has(name) && name !== found.defaultBranch) {
      news.push(
        ...taskNumbersIn(key, name).map((number) => ({ kind: "started" as const, number })),
      );
    }
  }
  for (const pull of found.pulls) {
    const before = known.pulls.get(pull.number);
    const numbers = taskNumbersIn(key, pull.branch, pull.title);
    // A stranger can't move tasks by naming them.
    const counts = !pull.fromOutside && (before !== undefined || pull.createdAt >= createdAt);
    if (pull.state === "open" && before?.state !== "open" && counts) {
      news.push(...numbers.map((number) => ({ kind: "opened" as const, number, pull })));
    }
    const mergedNow =
      pull.mergedAt !== null && (before !== undefined || pull.mergedAt >= createdAt);
    if (pull.state === "merged" && before?.state !== "merged" && mergedNow) {
      news.push(...numbers.map((number) => ({ kind: "merged" as const, number, pull })));
    }
  }
  return news;
}

interface MovesParts {
  repositories: Pick<
    RepositoriesRepository,
    "taskIds" | "hasOpenPull" | "person" | "personOnGithub"
  >;
  tasks: Pick<TasksService, "get" | "update">;
  stories: Pick<StoriesRepository, "add">;
}

export function createTaskMoves({ repositories, tasks, stories }: MovesParts) {
  // Whoever did it on GitHub when that is known, otherwise the person who connected the repository.
  async function actorsFor(row: RepositoryRow, { kind, pull }: TaskNews) {
    let accountId = pull?.accountIds.opened;
    if (kind === "merged") {
      accountId = pull?.accountIds.merged;
    }
    const found: SessionUser[] = [];
    const someone = accountId && (await repositories.personOnGithub(accountId));
    if (someone) {
      found.push(someone);
    }
    const connector = row.createdById && (await repositories.person(row.createdById));
    if (connector) {
      found.push(connector);
    }
    return found;
  }

  async function changesFor(row: RepositoryRow, { kind, number }: TaskNews) {
    const changes: UpdateTaskInput = {};
    if (kind === "started" && row.startedSectionId) {
      changes.sectionId = row.startedSectionId;
    }
    if (kind === "opened" && row.openedSectionId) {
      changes.sectionId = row.openedSectionId;
    }
    if (kind !== "merged") {
      return changes;
    }
    const ref = `${row.projectKey}-${number.toString()}`;
    // The rest of the work is still in review.
    if (await repositories.hasOpenPull(row.projectId, ref)) {
      return changes;
    }
    if (row.mergedSectionId) {
      changes.sectionId = row.mergedSectionId;
    }
    if (row.completesTasks) {
      changes.completed = true;
    }
    return changes;
  }

  async function move(row: RepositoryRow, news: TaskNews) {
    const changes = await changesFor(row, news);
    if (Object.keys(changes).length === 0) {
      return;
    }
    for (const actor of await actorsFor(row, news)) {
      const page = await tasks.get(actor, row.projectKey, news.number);
      if (page?.task.completed) {
        return;
      }
      const moved = page && (await tasks.update(actor, row.projectKey, news.number, changes));
      if (typeof moved === "object") {
        return;
      }
    }
  }

  // Gives the tasks that something happened to.
  return async (row: RepositoryRow, news: TaskNews[]) => {
    const ids = await repositories.taskIds(
      row.projectId,
      news.map(({ number }) => number),
    );
    for (const one of news) {
      const taskId = ids.get(one.number);
      if (!taskId) {
        continue;
      }
      if (one.pull && one.kind !== "started") {
        const text = `#${one.pull.number.toString()} ${one.pull.title}`;
        await stories.add(taskId, null, `pull_${one.kind}`, text);
      }
      await move(row, one);
    }
    return [...ids.values()];
  };
}

export type TaskMoves = ReturnType<typeof createTaskMoves>;
