import type { WebhookDelivery, WebhookKind } from "@devidian/shared";

export const EVENT_LABELS: Record<WebhookDelivery["event"], string> = {
  "task.created": "Task created",
  "task.changed": "Task changed",
  "task.completed": "Task completed",
  "task.reopened": "Task reopened",
  "task.deleted": "Task deleted",
  "comment.added": "Comment added",
  "sprint.started": "Sprint started",
  "sprint.completed": "Sprint completed",
  "decision.asked": "Decision asked for",
  "decision.made": "Decision made",
  test: "Test",
};

export const KIND_LABELS: Record<WebhookKind, string> = {
  slack: "Slack",
  discord: "Discord",
  teams: "Microsoft Teams",
  json: "Another program",
};

export const ADDRESS_HINTS: Record<WebhookKind, string> = {
  slack: "In Slack, make an app with an incoming webhook and copy its address.",
  discord: "In Discord: Edit channel > Integrations > Webhooks > New webhook > Copy URL.",
  teams:
    "In Teams: Workflows on the channel > the template for webhook requests, and copy its address.",
  json: "Gets every event as signed JSON.",
};

export const ADDRESS_EXAMPLES: Record<WebhookKind, string> = {
  slack: "https://hooks.slack.com/services/…",
  discord: "https://discord.com/api/webhooks/…",
  teams: "https://….powerplatform.com/…",
  json: "https://example.com/devidian",
};

export function problemOf({ status, error }: Pick<WebhookDelivery, "status" | "error">) {
  if (error) {
    return error;
  }
  return `It answered with error ${String(status)}`;
}
