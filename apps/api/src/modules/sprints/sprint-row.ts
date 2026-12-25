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
  plannedTasks: sprint.plannedTasks,
  plannedPoints: sprint.plannedPoints,
};

interface SprintTimes {
  startedAt: Date | null;
  completedAt: Date | null;
}

interface PlannedColumns {
  plannedTasks: number | null;
  plannedPoints: number | null;
}

type SprintRow = Omit<Sprint, "state" | "completedAt" | "planned"> & SprintTimes & PlannedColumns;

function plannedIn({ plannedTasks, plannedPoints }: PlannedColumns) {
  if (plannedTasks === null || plannedPoints === null) {
    return null;
  }
  return { tasks: plannedTasks, points: plannedPoints };
}

export function sprintState({ startedAt, completedAt }: SprintTimes): SprintState {
  if (completedAt) {
    return "completed";
  }
  if (startedAt) {
    return "active";
  }
  return "planned";
}

export function toSprint(from: SprintRow): Sprint {
  const { startedAt, completedAt, plannedTasks, plannedPoints, ...row } = from;
  return {
    ...row,
    state: sprintState({ startedAt, completedAt }),
    completedAt: completedAt?.toISOString() ?? null,
    planned: plannedIn({ plannedTasks, plannedPoints }),
  };
}
