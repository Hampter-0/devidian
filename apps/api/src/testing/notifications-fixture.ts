import type { InboxPage, Task } from "@devidian/shared";
import { eq, user, workspace } from "@devidian/db";
import { addUser } from "./members-fixture.js";
import { createTestServer } from "./test-server.js";

export type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

// Jane and John in Amsterdam, in one project.
export async function notificationsFixture() {
  const server = await createTestServer();
  await server.db.insert(workspace).values({ name: "Hampter Inc" });
  const jane = await addUser(server, "Jane Doe", "owner");
  const john = await addUser(server, "John Doe", "member");
  for (const { id } of [jane, john]) {
    await server.db.update(user).set({ timezone: "Europe/Amsterdam" }).where(eq(user.id, id));
  }

  const call = (actor: TestUser, method: Method, url: string, payload?: object) =>
    server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });

  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id, john.id] });
  server.emails.length = 0;

  return {
    ...server,
    jane,
    john,
    call,
    settings: (actor: TestUser, changes: object) =>
      call(actor, "PATCH", "/api/notification-settings", changes),
    inbox: async (actor: TestUser) =>
      (await call(actor, "GET", "/api/inbox")).json<InboxPage>().items,
    addTask: async (title: string, changes: object = {}) => {
      const made = await call(jane, "POST", "/api/projects/DEV/tasks", { title });
      const { number } = made.json<Task>();
      const url = `/api/projects/DEV/tasks/${String(number)}`;
      return (await call(jane, "PATCH", url, changes)).json<Task>();
    },
    change: (actor: TestUser, task: Task, changes: object) =>
      call(actor, "PATCH", `/api/projects/DEV/tasks/${String(task.number)}`, changes),
    comment: (actor: TestUser, task: Task, text: string, mentionIds: string[] = []) =>
      call(actor, "POST", `/api/tasks/${task.id}/comments`, { text, mentionIds }),
    sendMail: (now?: Date) => server.services.notificationMail.run(now),
  };
}

export type NotificationsFixture = Awaited<ReturnType<typeof notificationsFixture>>;
