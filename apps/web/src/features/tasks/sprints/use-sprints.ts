import type { CreateSprintInput, Sprint, StartSprintInput } from "@devidian/shared";
import { useState } from "react";
import {
  completeSprint,
  createSprint,
  deleteSprint,
  listSprints,
  startSprint,
  updateSprint,
} from "./sprints.api.js";

// A project's sprints. Changes throw when they fail, for the dialog they come from to tell.
export function useSprints(
  projectKey: string,
  initial: Sprint[],
  refreshTasks: () => Promise<void>,
) {
  const [list, setList] = useState(initial);

  // Tasks carry the name and state of their sprint, so they are read again too.
  async function reload() {
    const [sprints] = await Promise.all([listSprints(projectKey), refreshTasks()]);
    setList(sprints);
  }

  return {
    list,
    create: async (input: CreateSprintInput) => {
      await createSprint(projectKey, input);
      await reload();
    },
    update: async (sprint: Sprint, input: CreateSprintInput) => {
      await updateSprint(projectKey, sprint.id, input);
      await reload();
    },
    start: async (sprint: Sprint, input: CreateSprintInput, days: StartSprintInput) => {
      await updateSprint(projectKey, sprint.id, input);
      await startSprint(projectKey, sprint.id, days);
      await reload();
    },
    complete: async (sprint: Sprint, moveTo: string | null) => {
      await completeSprint(projectKey, sprint.id, moveTo);
      await reload();
    },
    remove: async (sprint: Sprint) => {
      await deleteSprint(projectKey, sprint.id);
      await reload();
    },
  };
}

export type SprintActions = ReturnType<typeof useSprints>;
