import type { Task, WebhookDelivery } from "@devidian/shared";

// In the order they are named in a message.
export const TASK_PARTS = {
  title: "name",
  description: "description",
  assignees: "assignees",
  dates: "dates",
  section: "section",
  sprint: "sprint",
  priority: "priority",
  estimate: "estimate",
  labels: "labels",
  type: "type",
  approval: "approval",
  visibility: "visibility",
  parent: "parent task",
  projects: "projects",
  fields: "fields",
  attachments: "attachments",
} as const;

export type TaskPart = keyof typeof TASK_PARTS;

export interface WebhookActor {
  id: string;
  name: string;
}

export interface TaskPayload {
  id: string;
  ref: string;
  url: string;
  title: string;
  description: string;
  completed: boolean;
  type: Task["type"];
  approval: Task["approval"];
  priority: Task["priority"];
  estimate: number | null;
  startDate: string | null;
  dueDate: string | null;
  section: string | null;
  sprint: string | null;
  labels: string[];
  assignees: WebhookActor[];
}

// What a program on the other side gets. docs/WEBHOOKS.md describes it, so only add to it.
export interface WebhookPayload {
  event: WebhookDelivery["event"];
  at: string;
  actor: WebhookActor | null;
  project: { key: string; name: string } | null;
  task?: TaskPayload;
  changes?: TaskPart[];
  comment?: { id: string; text: string };
  sprint?: {
    id: string;
    name: string;
    goal: string;
    startDate: string | null;
    endDate: string | null;
    url: string;
  };
  decision?: {
    id: string;
    question: string;
    outcome: string | null;
    reason: string | null;
    url: string;
  };
}

export function taskPayload(task: Task, section: string | null, appUrl: string): TaskPayload {
  const ref = `${task.projectKey}-${String(task.number)}`;
  return {
    id: task.id,
    ref,
    url: `${appUrl}/tasks/${ref}`,
    title: task.title,
    description: task.description,
    completed: task.completed,
    type: task.type,
    approval: task.approval,
    priority: task.priority,
    estimate: task.estimate,
    startDate: task.startDate,
    dueDate: task.dueDate,
    section,
    sprint: task.sprint?.name ?? null,
    labels: task.labels.map(({ name }) => name),
    assignees: task.assignees.map(({ id, name }) => ({ id, name })),
  };
}

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);
const datesOf = ({ startDate, startTime, dueDate, dueTime, repeat }: Task) => [
  startDate,
  startTime,
  dueDate,
  dueTime,
  repeat,
];
const idsOf = (list: { id: string }[]) => list.map(({ id }) => id).sort();

export function changedParts(before: Task, after: Task): TaskPart[] {
  const changed: Partial<Record<TaskPart, boolean>> = {
    title: before.title !== after.title,
    description: before.description !== after.description,
    assignees: !same(idsOf(before.assignees), idsOf(after.assignees)),
    dates: !same(datesOf(before), datesOf(after)),
    section: before.sectionId !== after.sectionId,
    sprint: before.sprint?.id !== after.sprint?.id,
    priority: before.priority !== after.priority,
    estimate: before.estimate !== after.estimate,
    labels: !same(idsOf(before.labels), idsOf(after.labels)),
    type: before.type !== after.type,
    approval: before.approval !== after.approval,
    visibility: before.isPublic !== after.isPublic,
    parent: before.parentId !== after.parentId,
  };
  return partsIn((part) => changed[part] === true);
}

export function partsIn(has: (part: TaskPart) => boolean) {
  return (Object.keys(TASK_PARTS) as TaskPart[]).filter(has);
}
