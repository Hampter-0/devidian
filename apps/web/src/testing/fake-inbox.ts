import type { ChangeNotificationsInput, InboxNotification } from "@devidian/shared";
import type { FakeTask } from "./fake-tasks.js";

export interface FakeInboxState {
  notifications: InboxNotification[];
}

export function fakeNotification(
  kind: InboxNotification["kind"],
  task: FakeTask | null,
  extra: Partial<InboxNotification> = {},
): InboxNotification {
  const link = task && { ...task, projectName: "Devidian" };
  return {
    id: crypto.randomUUID(),
    kind,
    task: link,
    vaultItem: null,
    sprint: null,
    meeting: null,
    chat: null,
    decision: null,
    actor: { id: crypto.randomUUID(), name: "John Doe", image: null },
    text: "",
    storyId: null,
    noteCommentId: null,
    day: null,
    tasks: [],
    createdAt: new Date().toISOString(),
    read: false,
    archived: false,
    bookmarked: false,
    ...extra,
  };
}

function inView(item: InboxNotification, view: string | null) {
  if (view === "bookmarks") {
    return item.bookmarked;
  }
  if (view === "archive") {
    return item.archived;
  }
  return !item.archived && (view !== "mentions" || item.kind === "mentioned");
}

function list(state: FakeInboxState, query: string) {
  const params = new URLSearchParams(query);
  const items = state.notifications.filter(
    (item) =>
      inView(item, params.get("view")) &&
      !(item.read && params.has("unread")) &&
      (item.kind === "mentioned" || !params.has("mentions")),
  );
  return Response.json({ items, more: false });
}

export function inboxResponse(state: FakeInboxState, url: string, method: string, body: unknown) {
  const [path = "", query = ""] = url.split("?");
  if (path === "/api/inbox/unread") {
    const unread = state.notifications.filter((item) => !item.read && !item.archived);
    const latest = state.notifications[0]?.createdAt ?? null;
    return Response.json({ count: unread.length, latest });
  }
  if (path === "/api/inbox/archive-all") {
    const open = state.notifications.filter((item) => !item.archived);
    for (const item of open) {
      item.archived = true;
    }
    return Response.json({ ids: open.map(({ id }) => id) });
  }
  if (path !== "/api/inbox") {
    return undefined;
  }
  if (method === "GET") {
    return list(state, query);
  }
  const { ids, ...changes } = body as ChangeNotificationsInput;
  for (const item of state.notifications.filter(({ id }) => ids.includes(id))) {
    Object.assign(item, changes);
  }
  return new Response(null, { status: 204 });
}
