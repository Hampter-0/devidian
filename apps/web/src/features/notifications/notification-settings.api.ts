import {
  notificationSettingsPageSchema,
  type NotificationChangesInput,
  type NotificationKind,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

// Your own settings, or what everyone has who didn't choose something else.
export type SettingsScope = "own" | "workspace";

const URLS: Record<SettingsScope, string> = {
  own: "/api/notification-settings",
  workspace: "/api/workspace/notification-settings",
};

async function request(scope: SettingsScope, method: string, body?: unknown) {
  const response = await apiFetch(URLS[scope], method, body);
  return notificationSettingsPageSchema.parse(await response.json());
}

export const getNotificationSettings = (scope: SettingsScope) => request(scope, "GET");

export const changeNotificationSettings = (
  scope: SettingsScope,
  changes: NotificationChangesInput,
) => request(scope, "PATCH", changes);

export const resetNotificationSettings = (scope: SettingsScope) => request(scope, "DELETE");

export async function reportTimezone(timezone: string) {
  await apiFetch(`${URLS.own}/timezone`, "PUT", { timezone });
}

export async function unsubscribe(token: string, kind?: NotificationKind) {
  const query = new URLSearchParams({ token });
  if (kind) {
    query.set("kind", kind);
  }
  await apiFetch(`/api/unsubscribe?${query.toString()}`, "POST");
}
