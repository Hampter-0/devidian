import { taskRef, type Field, type FieldValue, type Story, type Task } from "@devidian/shared";
import { leaveOutEmpty } from "./leave-out-empty.js";
import type { ProjectDetails } from "./project-details.js";

type Known = Pick<ProjectDetails, "sections" | "fields" | "people">;

function stateOf({ completed, type, approval }: Task) {
  if (type === "approval") {
    return approval;
  }
  if (completed) {
    return "completed";
  }
  return "open";
}

function priorityOf({ priority }: Task) {
  if (priority === "none") {
    return null;
  }
  return priority;
}

// A task in a list.
export function shortTask(task: Task, appUrl: string, known?: Known) {
  const ref = taskRef(task.projectKey, task.number);
  const section = known?.sections.find(({ id }) => id === task.sectionId);
  return leaveOutEmpty({
    task: ref,
    title: task.title,
    url: `${appUrl}/tasks/${ref}`,
    state: stateOf(task),
    projects: task.projects.map(({ key }) => key),
    section: section?.name,
    sprint: task.sprint?.name,
    assignees: task.assignees.map(({ name }) => name),
    labels: task.labels.map(({ name }) => name),
    priority: priorityOf(task),
    estimate: task.estimate,
    startDate: task.startDate,
    dueDate: task.dueDate,
  });
}

function fieldText(value: FieldValue, field: Field, task: Task, known: Known) {
  const nameOf = (id: string) =>
    field.options.find((option) => option.id === id)?.name ??
    known.people.find((person) => person.id === id)?.name ??
    task.fieldLabels[id] ??
    id;
  if (typeof value === "string") {
    return nameOf(value);
  }
  if (Array.isArray(value)) {
    return value.map(nameOf);
  }
  return value;
}

function fieldsOf(task: Task, known: Known) {
  const filled = known.fields.flatMap((field) => {
    const value = task.fields[field.id];
    if (value === undefined || value === null) {
      return [];
    }
    return [[field.name, fieldText(value, field, task, known)]];
  });
  if (filled.length === 0) {
    return null;
  }
  return Object.fromEntries(filled) as Record<string, unknown>;
}

const refsOf = (tasks: Task["blockedBy"]) =>
  tasks.map(({ projectKey, number, title }) => `${taskRef(projectKey, number)} ${title}`);

function commentView({ id, author, createdAt, text, parentId, attachments }: Story) {
  return leaveOutEmpty({
    id,
    by: author?.name ?? "Someone who left",
    at: createdAt,
    text,
    replyTo: parentId,
    files: attachments.map(({ name }) => name),
  });
}

interface WholeTask {
  task: Task;
  subtasks: Task[];
  stories: Story[];
}

export function wholeTask({ task, subtasks, stories }: WholeTask, appUrl: string, known: Known) {
  return leaveOutEmpty({
    ...shortTask(task, appUrl, known),
    description: task.description,
    startTime: task.startTime,
    dueTime: task.dueTime,
    repeats: task.repeat,
    fields: fieldsOf(task, known),
    blockedBy: refsOf(task.blockedBy),
    blocking: refsOf(task.blocking),
    files: task.attachmentCount || null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    completedAt: task.completedAt,
    subtasks: subtasks.map((subtask) => shortTask(subtask, appUrl)),
    comments: stories.filter(({ kind }) => kind === "comment").map(commentView),
  });
}
