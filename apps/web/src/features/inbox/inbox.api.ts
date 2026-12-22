import {
  archivedAllSchema,
  inboxPageSchema,
  unreadSchema,
  type InboxQuery,
  type NotificationChanges,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function listInbox(query: Partial<InboxQuery>) {
  // The filters that are off fall away in JSON.
  const set = JSON.parse(JSON.stringify(query)) as Record<string, string | number | boolean>;
  const params = new URLSearchParams(
    Object.entries(set).map(([name, value]) => [name, String(value)]),
  );
  const response = await apiFetch(`/api/inbox?${params.toString()}`);
  return inboxPageSchema.parse(await response.json());
}

export async function getUnread() {
  const response = await apiFetch("/api/inbox/unread");
  return unreadSchema.parse(await response.json());
}

export async function changeNotifications(ids: string[], changes: NotificationChanges) {
  await apiFetch("/api/inbox", "PATCH", { ids, ...changes });
}

export async function archiveAll() {
  const response = await apiFetch("/api/inbox/archive-all", "POST");
  return archivedAllSchema.parse(await response.json()).ids;
}
