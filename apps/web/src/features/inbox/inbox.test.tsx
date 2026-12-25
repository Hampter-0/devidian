import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeNotification } from "../../testing/fake-inbox.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeComment, fakeNote } from "../../testing/fake-vault.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { addDays, todayIsoDate } from "../../lib/iso-date.js";
import { groupByDay } from "./day-groups.js";

const today = todayIsoDate();
const task = { ...fakeTask("DEV", 1, "Feed the hampter"), dueDate: today };
const other = { ...fakeTask("DEV", 2, "Clean the cage"), dueDate: addDays(today, -3) };
let api: ReturnType<typeof installFakeApi>;

function item(name: string) {
  const row = screen.getByRole("button", { name }).closest("li");
  if (!row) {
    throw new Error(`No notification ${name}`);
  }
  return within(row);
}

beforeEach(() => {
  localStorage.clear();
  api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    tasks: [structuredClone(task), structuredClone(other)],
    notifications: [
      fakeNotification("mentioned", task, { text: "Hi @Jane Doe", storyId: crypto.randomUUID() }),
      fakeNotification("due", other, { text: today, read: true }),
      fakeNotification("today", null, {
        actor: null,
        day: today,
        tasks: [
          { ...task, projectName: "" },
          { ...other, projectName: "" },
        ],
      }),
    ],
  });
});

afterEach(cleanup);

describe("the inbox", () => {
  it("shows what happened and how much is unread", async () => {
    renderApp("/inbox");
    await screen.findByRole("button", { name: "Open Feed the hampter" }, slow);
    expect(item("Open Feed the hampter").getByText(/John Doe mentioned you/)).toBeDefined();
    expect(item("Open Clean the cage").getByText(/changed the due date to Today/)).toBeDefined();
    expect(screen.getByText("Your tasks for today")).toBeDefined();
    expect(await screen.findByRole("link", { name: "Inbox, 2 unread" })).toBeDefined();
  });

  it("opens the task beside the list and marks it read", async () => {
    const router = renderApp("/inbox");
    fireEvent.click(await screen.findByRole("button", { name: "Open Feed the hampter" }, slow));
    expect(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow)).toBeDefined();
    expect(router.state.location.hash).toBe(`comment-${api.notifications[0]?.storyId ?? ""}`);
    expect(api.notifications[0]?.read).toBe(true);
    expect(await screen.findByRole("link", { name: "Inbox, 1 unread" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Close details" }));
    await waitFor(() => {
      expect(screen.queryByRole("complementary", { name: "DEV-1 details" })).toBeNull();
    });
  });

  it("archives, brings back and bookmarks", async () => {
    renderApp("/inbox");
    await screen.findByRole("button", { name: "Open Clean the cage" }, slow);
    fireEvent.click(item("Open Clean the cage").getByRole("button", { name: "Bookmark" }));
    fireEvent.click(item("Open Clean the cage").getByRole("button", { name: "Archive" }));
    expect(screen.queryByRole("button", { name: "Open Clean the cage" })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await screen.findByRole("button", { name: "Open Clean the cage" });
    expect(api.notifications[1]).toMatchObject({ archived: false, bookmarked: true });

    fireEvent.click(screen.getByRole("link", { name: "Bookmarks" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Open Feed the hampter" })).toBeNull();
    });
    expect(await screen.findByRole("button", { name: "Open Clean the cage" })).toBeDefined();
  });

  it("archives everything", async () => {
    renderApp("/inbox");
    fireEvent.click(await screen.findByRole("button", { name: "Archive all notifications" }, slow));
    expect(await screen.findByText("You're all caught up")).toBeDefined();
    expect(await screen.findByRole("link", { name: "Inbox" })).toBeDefined();
    expect(api.notifications.every(({ archived }) => archived)).toBe(true);
  });

  it("filters and remembers how dense it is", async () => {
    const router = renderApp("/inbox");
    fireEvent.click(await screen.findByRole("button", { name: "Filter" }, slow));
    fireEvent.click(await screen.findByRole("button", { name: "Unread only" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Open Clean the cage" })).toBeNull();
    });
    expect(router.state.location.search).toMatchObject({ unread: true });
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(await screen.findByRole("button", { name: "Open Clean the cage" })).toBeDefined();
  });

  it("ticks off a task of today", async () => {
    renderApp("/inbox");
    fireEvent.click(await screen.findByRole("button", { name: "Mark DEV-2 complete" }, slow));
    expect(screen.getByRole("button", { name: "Mark DEV-2 incomplete" })).toBeDefined();
    await waitFor(() => {
      expect(api.tasks[1]?.completed).toBe(true);
    });
  });
});

describe("a notification about a note", () => {
  it("opens the note at the comment and marks it read", async () => {
    const note = fakeNote("Cage plans", "A bigger wheel");
    const comment = fakeComment("What do you think, @Jane Doe?", "John Doe");
    const vaultItem = { vaultId: "v1", kind: "note" as const, id: note.id, name: note.title };
    api = installFakeApi({
      notes: [note],
      comments: [comment],
      notifications: [
        fakeNotification("mentioned", null, {
          vaultItem,
          text: comment.text,
          noteCommentId: comment.id,
        }),
        fakeNotification("shared", null, { vaultItem, text: "note" }),
      ],
    });
    const router = renderApp("/inbox");
    const [mention] = await screen.findAllByRole("button", { name: "Open Cage plans" }, slow);
    expect(screen.getByText(/John Doe mentioned you/)).toBeDefined();
    expect(screen.getByText(/What do you think/)).toBeDefined();
    expect(screen.getByText(/John Doe shared this note with you/)).toBeDefined();

    fireEvent.click(mention ?? document.body);
    expect(await screen.findByRole("article", { name: "Cage plans" }, slow)).toBeDefined();
    expect(router.state.location.search).toMatchObject({ note: note.id });
    expect(router.state.location.hash).toBe(`comment-${comment.id}`);
    expect((await screen.findByText(/What do you think/)).closest("li")?.id).toBe(
      `comment-${comment.id}`,
    );
    expect(api.notifications.map(({ read }) => read)).toEqual([true, false]);
  });
});

it("tells that a sprint ends and opens it", async () => {
  const sprint = {
    id: crypto.randomUUID(),
    name: "Sprint 4",
    endDate: addDays(today, 1),
    state: "active" as const,
    projectKey: "DEV",
    projectName: "Devidian",
    openTasks: 3,
  };
  const late = { ...sprint, name: "Sprint 3", endDate: addDays(today, -1), openTasks: 1 };
  const done = { ...sprint, name: "Sprint 2", state: "completed" as const };
  api.notifications = [sprint, late, done].map((one) =>
    fakeNotification("sprint", null, { actor: null, sprint: one }),
  );
  const router = renderApp("/inbox");
  const open = await screen.findByRole("button", { name: "Open Sprint 4 in Devidian" }, slow);
  expect(item("Open Sprint 4 in Devidian").getByText(/Ends tomorrow, 3 open tasks/)).toBeDefined();
  expect(
    item("Open Sprint 3 in Devidian").getByText(/Ran past its last day, 1 open task/),
  ).toBeDefined();
  expect(item("Open Sprint 2 in Devidian").getByText(/This sprint is completed/)).toBeDefined();

  fireEvent.click(open);
  await waitFor(() => {
    expect(router.state.location.pathname).toBe("/projects/DEV/sprints");
  });
  expect(api.notifications.map(({ read }) => read)).toEqual([true, false, false]);
});

it("groups by how long ago it was", () => {
  const at = (days: number) =>
    fakeNotification("completed", task, {
      createdAt: new Date(`${addDays("2026-12-24", -days)}T12:00:00`).toISOString(),
    });
  const groups = groupByDay([at(0), at(1), at(1), at(5), at(20), at(90)], "2026-12-24");
  expect(groups.map(({ label, items }) => `${label} ${String(items.length)}`)).toEqual([
    "Today 1",
    "Yesterday 2",
    "Past 7 days 1",
    "Past 30 days 1",
    "Earlier 1",
  ]);
});
