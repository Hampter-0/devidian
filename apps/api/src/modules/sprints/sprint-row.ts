import { sprint } from "@devidian/db";
import type { Sprint, SprintState } from "@devidian/shared";

export const sprintColumns = {
  id: sprint.id,
  name: sprint.name,
  goal: sprint.goal,
  startDate: sprint.startDate,
  endDate: sprint.endDate,
  startedAt: sprint.startedAt,
  completedAt: sprint.completedAt,
};

interface SprintTimes {
  startedAt: Date | null;
  completedAt: Date | null;
}

type SprintRow = Omit<Sprint, "state" | "completedAt"> & SprintTimes;

export function sprintState({ startedAt, completedAt }: SprintTimes): SprintState {
  if (completedAt) {
    return "completed";
  }
  if (startedAt) {
    return "active";
  }
  return "planned";
}

export function toSprint({ startedAt, completedAt, ...row }: SprintRow): Sprint {
  return {
    ...row,
    state: sprintState({ startedAt, completedAt }),
    completedAt: completedAt?.toISOString() ?? null,
  };
}
