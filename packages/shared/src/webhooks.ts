import { z } from "zod";
import { personSchema } from "./people.js";

export const WEBHOOK_NAME_MAX = 100;
export const WEBHOOK_URL_MAX = 2000;

export const WEBHOOK_EVENTS = [
  "task.created",
  "task.changed",
  "task.completed",
  "task.reopened",
  "task.deleted",
  "comment.added",
  "sprint.started",
  "sprint.completed",
  "decision.asked",
  "decision.made",
] as const;
export const webhookEventSchema = z.enum(WEBHOOK_EVENTS);

// What is on the other side: a chat that shows a message, or a program that reads the event as JSON.
export const WEBHOOK_KINDS = ["slack", "discord", "teams", "json"] as const;
export const webhookKindSchema = z.enum(WEBHOOK_KINDS);

const url = z
  .url({
    protocol: /^https?$/,
    error: "Use an address that starts with https://",
    abort: true,
  })
  .max(WEBHOOK_URL_MAX)
  .refine(
    (value) => !/^https?:[\\/]*[^\\/?#]*@/i.test(value),
    "Leave the name and password out of the address",
  );

export const createWebhookSchema = z.object({
  name: z.string().trim().min(1, "Give the webhook a name").max(WEBHOOK_NAME_MAX),
  kind: webhookKindSchema,
  url,
  events: z.array(webhookEventSchema).min(1, "Pick at least one event"),
});
export const updateWebhookSchema = createWebhookSchema.extend({ active: z.boolean() }).partial();

export const webhookSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: webhookKindSchema,
  // Whoever has the whole address can post there, so only its host is shown.
  host: z.string(),
  events: z.array(webhookEventSchema),
  active: z.boolean(),
  // Null when the account is gone.
  creator: personSchema.nullable(),
  // One for the workspace sends what its creator can see, so only they say where that goes.
  mayEdit: z.boolean(),
  // How the last one went; null when nothing was sent yet.
  last: z.object({ ok: z.boolean(), at: z.iso.datetime() }).nullable(),
});
export const webhooksSchema = z.array(webhookSchema);

// To check that a message comes from here. It is only shown once.
export const webhookSecretSchema = z.object({ secret: z.string() });
export const createdWebhookSchema = z.object({
  webhook: webhookSchema,
  // Null for a chat, which doesn't check it.
  secret: z.string().nullable(),
});

export const webhookDeliverySchema = z.object({
  id: z.string(),
  event: z.union([webhookEventSchema, z.literal("test")]),
  state: z.enum(["waiting", "sent", "failed"]),
  // What the other side answered; null when it didn't.
  status: z.number().int().nullable(),
  error: z.string().nullable(),
  tries: z.number().int(),
  createdAt: z.iso.datetime(),
  // When it is tried again, while it waits.
  nextAt: z.iso.datetime().nullable(),
});
export const webhookDeliveriesSchema = z.array(webhookDeliverySchema);

export type WebhookEvent = z.infer<typeof webhookEventSchema>;
export type WebhookKind = z.infer<typeof webhookKindSchema>;
export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
export type UpdateWebhookInput = z.infer<typeof updateWebhookSchema>;
export type Webhook = z.infer<typeof webhookSchema>;
export type CreatedWebhook = z.infer<typeof createdWebhookSchema>;
export type WebhookDelivery = z.infer<typeof webhookDeliverySchema>;
