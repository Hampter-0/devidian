import { attachmentSchema, type AttachmentPlace } from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../../lib/api.js";

const path = (taskId: string) => `/api/tasks/${taskId}/attachments`;

export async function listAttachments(taskId: string) {
  const response = await apiFetch(path(taskId));
  return z.array(attachmentSchema).parse(await response.json());
}

export function uploadUrl(taskId: string, name: string, place: AttachmentPlace) {
  return `${path(taskId)}?${new URLSearchParams({ name, place }).toString()}`;
}

export async function deleteAttachment(id: string) {
  await apiFetch(`/api/attachments/${id}`, "DELETE");
}
