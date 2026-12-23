import {
  changedSettings,
  DEFAULT_NOTIFICATION_SETTINGS,
  withChanges,
  type NotificationChangesInput,
  type ReminderMoment,
} from "@devidian/shared";

export interface FakeNotificationSettingsState {
  mail: boolean;
  notificationChanges: Record<"own" | "workspace", NotificationChangesInput>;
  // By task id.
  taskReminders: Record<string, ReminderMoment[]>;
}

export function fakeNotificationSettingsState(): FakeNotificationSettingsState {
  return { mail: true, notificationChanges: { own: {}, workspace: {} }, taskReminders: {} };
}

function pageOf(state: FakeNotificationSettingsState, scope: "own" | "workspace") {
  const { own, workspace } = state.notificationChanges;
  const defaults = withChanges(DEFAULT_NOTIFICATION_SETTINGS, workspace);
  const settings = { own: withChanges(defaults, own), workspace: defaults }[scope];
  const changed = Object.keys(state.notificationChanges[scope]).length > 0;
  return { settings, changed, mail: state.mail };
}

function remindersResponse(
  state: FakeNotificationSettingsState,
  taskId: string,
  method: string,
  body: unknown,
) {
  if (method === "PUT") {
    state.taskReminders[taskId] = (body as { moments: ReminderMoment[] }).moments;
  }
  if (method === "DELETE") {
    Reflect.deleteProperty(state.taskReminders, taskId);
  }
  const { settings, mail } = pageOf(state, "own");
  const own = state.taskReminders[taskId];
  return Response.json({
    moments: own ?? settings.reminders,
    own: own !== undefined,
    time: settings.reminderTime,
    mail,
  });
}

export function notificationSettingsResponse(
  state: FakeNotificationSettingsState,
  url: string,
  method: string,
  body: unknown,
) {
  const [, taskId] = /^\/api\/tasks\/([^/]+)\/reminders$/.exec(url) ?? [];
  if (taskId) {
    return remindersResponse(state, taskId, method, body);
  }
  if (url.startsWith("/api/unsubscribe")) {
    if (!url.includes("token=valid")) {
      return Response.json({ message: "This link isn't valid" }, { status: 400 });
    }
    return new Response(null, { status: 204 });
  }
  const scopes = {
    "/api/notification-settings": "own",
    "/api/workspace/notification-settings": "workspace",
  } as const;
  const scope = Object.entries(scopes).find(([path]) => path === url)?.[1];
  if (!scope) {
    return undefined;
  }
  if (method === "PATCH") {
    const changes = body as NotificationChangesInput;
    state.notificationChanges[scope] = changedSettings(state.notificationChanges[scope], changes);
  }
  if (method === "DELETE") {
    state.notificationChanges[scope] = {};
  }
  return Response.json(pageOf(state, scope));
}
