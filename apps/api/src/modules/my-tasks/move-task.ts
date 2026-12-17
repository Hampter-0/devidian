import type { MoveTaskInput, SessionUser } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { MyTasksRepository, Place } from "./my-tasks.repository.js";
import type { MoveTaskRepository } from "./move-task.repository.js";

type Projects = Pick<ProjectsRepository, "listVisible" | "findVisible">;

export type MoveResult = "moved" | "not-found" | "subtask";

async function seeing(projects: Projects, userIds: string[], key: string) {
  const sees = await Promise.all(
    userIds.map(async (id) => (await projects.findVisible(id, key)) !== undefined),
  );
  return userIds.filter((_, index) => sees[index]);
}

// Back in your own tasks it goes to the section it had in your My tasks.
function placeIn(toPersonal: boolean, myPlace: Place | undefined) {
  if (!toPersonal) {
    return null;
  }
  return myPlace ?? null;
}

// A task of your own gets you as assignee in a project, or it would leave your My tasks.
function assigneeOf(fromPersonal: boolean, userId: string) {
  if (fromPersonal) {
    return userId;
  }
  return null;
}

// Moves one of your tasks, with its subtasks, to a project you can see or back to only you.
// It stays where it was in your My tasks either way.
export function createMoveTask(
  projects: Projects,
  repository: MyTasksRepository,
  moving: MoveTaskRepository,
) {
  return async (actor: SessionUser, taskId: string, input: MoveTaskInput): Promise<MoveResult> => {
    const personal = await repository.personalFor(actor.id);
    const target = await projects.findVisible(actor.id, input.projectKey);
    const found = await moving.find(taskId);
    const visible = await projects.listVisible(actor.id, false);
    const allowed = [personal.id, ...visible.map((item) => item.id)];
    if (!target || target.archived || !found || !allowed.includes(found.projectId)) {
      return "not-found";
    }
    if (found.parentId) {
      return "subtask";
    }
    if (found.projectId === target.id) {
      return "moved";
    }
    const fromPersonal = found.projectId === personal.id;
    const toPersonal = target.id === personal.id;
    const myPlace = (await repository.places(actor.id, [taskId])).get(taskId);
    await moving.move({
      taskId,
      toProjectId: target.id,
      place: placeIn(toPersonal, myPlace),
      keepAssigneeIds: await seeing(projects, found.assigneeIds, target.key),
      addAssigneeId: assigneeOf(fromPersonal, actor.id),
    });
    if (fromPersonal) {
      await moving.setPlace(actor.id, taskId, found.place);
    }
    if (toPersonal) {
      await moving.setPlace(actor.id, taskId, null);
    }
    return "moved";
  };
}
