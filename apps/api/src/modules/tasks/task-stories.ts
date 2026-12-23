import type { Task, UpdateTaskInput } from "@devidian/shared";
import type { StoriesRepository } from "./stories.repository.js";

type Entry = [Parameters<StoriesRepository["add"]>[2], string?];

function names(task: Task) {
  return task.assignees.map((person) => person.name).join(", ");
}

function pick(value: boolean, yes: Entry, no: Entry) {
  if (value) {
    return yes;
  }
  return no;
}

// What a change is worth remembering as, for the task's activity.
export function changeStories(before: Task, after: Task, input: UpdateTaskInput): Entry[] {
  const entries: Entry[] = [];
  if (before.completed !== after.completed) {
    entries.push(pick(after.completed, ["completed"], ["reopened"]));
  }
  if (before.title !== after.title) {
    entries.push(["renamed", after.title]);
  }
  if (input.assigneeIds && names(before) !== names(after)) {
    entries.push(["assigned", names(after)]);
  }
  if (before.dueDate !== after.dueDate) {
    entries.push(["due", after.dueDate ?? ""]);
  }
  if (before.sprint?.id !== after.sprint?.id) {
    entries.push(["sprint", after.sprint?.name ?? ""]);
  }
  if (before.isPublic !== after.isPublic) {
    entries.push(pick(after.isPublic, ["public"], ["private"]));
  }
  if (before.type !== after.type) {
    entries.push(["type", after.type]);
  }
  if (before.approval !== after.approval) {
    entries.push(["approval", after.approval]);
  }
  return entries;
}
