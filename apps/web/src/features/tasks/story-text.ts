import type { Story, StoryKind, Task } from "@devidian/shared";
import { todayIsoDate } from "../../lib/iso-date.js";
import { dueLabel } from "../../lib/due-date.js";
import { APPROVAL_LABELS, TASK_TYPE_LABELS } from "./task-types.js";

type EventKind = Exclude<StoryKind, "comment">;

function assigned(names: string) {
  if (names === "") {
    return "removed the assignee";
  }
  return `assigned this to ${names}`;
}

function due(date: string) {
  if (date === "") {
    return "removed the due date";
  }
  return `changed the due date to ${dueLabel(date, todayIsoDate())}`;
}

function typeName(type: string) {
  return (TASK_TYPE_LABELS.find(([name]) => name === type)?.[1] ?? type).toLowerCase();
}

const TEXTS: Record<EventKind, (text: string) => string> = {
  completed: () => "completed this task",
  reopened: () => "marked this task incomplete",
  renamed: (title) => `changed the name to “${title}”`,
  assigned,
  due,
  project_added: (name) => `added this to ${name}`,
  project_removed: (name) => `removed this from ${name}`,
  sprint: (name) => {
    if (name === "") {
      return "moved this to the backlog";
    }
    return `moved this to ${name}`;
  },
  public: () => "made this task public",
  private: () => "made this task private",
  type: (type) => `converted this to a ${typeName(type)}`,
  approval: (answer) =>
    `set the approval to ${APPROVAL_LABELS[answer as Task["approval"]].toLowerCase()}`,
  attached: (name) => `added ${name}`,
  merged: (title) => `merged this into “${title}”`,
  pull_opened: (pull) => `${pull} opened`,
  pull_merged: (pull) => `${pull} was merged`,
};

// Pull requests come from elsewhere, so there isn't always a person here to name.
export function storyName({ kind, author }: Story) {
  if (kind === "pull_opened" || kind === "pull_merged") {
    return "Pull request";
  }
  return author?.name ?? "Someone";
}

export function storyText(story: Story) {
  if (story.kind === "comment") {
    return story.text;
  }
  return TEXTS[story.kind](story.text);
}
