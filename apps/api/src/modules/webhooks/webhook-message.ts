import { TASK_PARTS, type WebhookPayload } from "./webhook-payload.js";

export interface WebhookMessage {
  before: string;
  // What it is about, without an address once it is gone.
  subject: { text: string; url: string | null } | null;
  after: string;
  quote: string;
}

const QUOTE_MAX = 500;

function shortened(text: string) {
  const trimmed = text.trim();
  if (trimmed.length <= QUOTE_MAX) {
    return trimmed;
  }
  return `${trimmed.slice(0, QUOTE_MAX).trimEnd()}…`;
}

function listed(words: string[]) {
  const last = words.at(-1) ?? "";
  if (words.length < 2) {
    return last;
  }
  return `${words.slice(0, -1).join(", ")} and ${last}`;
}

function verbOf({ event, changes = [] }: WebhookPayload) {
  switch (event) {
    case "task.created":
      return "created";
    case "task.changed":
      return `changed the ${listed(changes.map((part) => TASK_PARTS[part]))} of`;
    case "task.completed":
    case "sprint.completed":
      return "completed";
    case "task.reopened":
      return "reopened";
    case "task.deleted":
      return "deleted";
    case "comment.added":
      return "commented on";
    case "sprint.started":
      return "started";
    case "decision.asked":
      return "asked for a decision on";
    case "decision.made":
      return "decided on";
    case "test":
      return "tested this webhook. It works!";
  }
}

function subjectOf({ event, task, sprint, decision }: WebhookPayload): WebhookMessage["subject"] {
  if (task) {
    const text = `${task.ref} ${task.title}`;
    if (event === "task.deleted") {
      return { text, url: null };
    }
    return { text, url: task.url };
  }
  if (sprint) {
    return { text: sprint.name, url: sprint.url };
  }
  if (decision) {
    return { text: decision.question, url: decision.url };
  }
  return null;
}

function quoteOf({ comment, sprint, decision }: WebhookPayload) {
  if (comment) {
    return comment.text;
  }
  if (decision?.outcome) {
    return [decision.outcome, decision.reason].filter(Boolean).join("\n");
  }
  return sprint?.goal ?? "";
}

// An event in words, for a chat.
export function messageOf(payload: WebhookPayload): WebhookMessage {
  let after = "";
  if (payload.project) {
    after = ` in ${payload.project.name}`;
  }
  return {
    before: `${payload.actor?.name ?? "Someone"} ${verbOf(payload)}`,
    subject: subjectOf(payload),
    after,
    quote: shortened(quoteOf(payload)),
  };
}
