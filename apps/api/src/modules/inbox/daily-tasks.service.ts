import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { DailyTasksRepository } from "./daily-tasks.repository.js";

export interface DailyTasksService {
  // Gives everyone whose morning it is a list of what is due; doing it again changes nothing.
  run: (now?: Date) => Promise<void>;
}

// By the clock of the person. After the morning a list would come too late to plan with, and a
// task that gets today's date then would still set one off.
const MORNING = { from: 7, until: 12 };

function clockIn(timezone: string | null, now: Date) {
  // Swedish writes a moment as 2026-12-24 09:30:00.
  const local = now.toLocaleString("sv-SE", { timeZone: timezone ?? undefined });
  return { day: local.slice(0, 10), hour: Number(local.slice(11, 13)) };
}

function grouped<T>(items: T[], keyOf: (item: T) => string, valueOf: (item: T) => string) {
  const groups = new Map<string, string[]>();
  for (const item of items) {
    groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), valueOf(item)]);
  }
  return groups;
}

export function createDailyTasksService(
  daily: DailyTasksRepository,
  access: Pick<TaskAccessRepository, "visible">,
): DailyTasksService {
  async function give(day: string, userIds: string[]) {
    const due = grouped(
      await daily.due(userIds, day),
      ({ userId }) => userId,
      ({ taskId }) => taskId,
    );
    for (const [userId, taskIds] of due) {
      const visible = await access.visible(userId, taskIds);
      const shown = taskIds.filter((id) => visible.has(id));
      if (shown.length > 0) {
        await daily.add(userId, day, shown);
      }
    }
  }

  return {
    run: async (now = new Date()) => {
      const awake = (await daily.people())
        .map(({ id, timezone }) => ({ id, ...clockIn(timezone, now) }))
        .filter(({ hour }) => hour >= MORNING.from && hour < MORNING.until);
      const byDay = grouped(
        awake,
        ({ day }) => day,
        ({ id }) => id,
      );
      for (const [day, userIds] of byDay) {
        await give(day, userIds);
      }
    },
  };
}
