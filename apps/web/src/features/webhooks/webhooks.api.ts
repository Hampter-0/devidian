import {
  createdWebhookSchema,
  webhookDeliveriesSchema,
  webhookDeliverySchema,
  webhookSecretSchema,
  webhooksSchema,
  type CreateWebhookInput,
  type UpdateWebhookInput,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

// Those of a project, or of the workspace without a key.
function urlOf(projectKey: string | null) {
  if (projectKey === null) {
    return "/api/webhooks";
  }
  return `/api/projects/${projectKey}/webhooks`;
}

export async function listWebhooks(projectKey: string | null) {
  const response = await apiFetch(urlOf(projectKey));
  return webhooksSchema.parse(await response.json());
}

export async function createWebhook(projectKey: string | null, input: CreateWebhookInput) {
  const response = await apiFetch(urlOf(projectKey), "POST", input);
  return createdWebhookSchema.parse(await response.json());
}

export async function updateWebhook(id: string, changes: UpdateWebhookInput) {
  await apiFetch(`/api/webhooks/${id}`, "PATCH", changes);
}

export async function deleteWebhook(id: string) {
  await apiFetch(`/api/webhooks/${id}`, "DELETE");
}

export async function newWebhookSecret(id: string) {
  const response = await apiFetch(`/api/webhooks/${id}/secret`, "POST");
  return webhookSecretSchema.parse(await response.json()).secret;
}

export async function testWebhook(id: string) {
  const response = await apiFetch(`/api/webhooks/${id}/test`, "POST");
  return webhookDeliverySchema.parse(await response.json());
}

export async function listDeliveries(id: string) {
  const response = await apiFetch(`/api/webhooks/${id}/deliveries`);
  return webhookDeliveriesSchema.parse(await response.json());
}

export async function sendAgain(deliveryId: string) {
  await apiFetch(`/api/webhook-deliveries/${deliveryId}/again`, "POST");
}
