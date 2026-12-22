import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "member");
const devidian = fakeProject("Devidian", "DEV", { memberIds: [jane.id, john.id] });
const website = fakeProject("Website", "WEB", { memberIds: [jane.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const task = fakeTask("DEV", 1, "Write the setup guide");
  const other = fakeTask("DEV", 2, "Record a video");
  const api = installFakeApi({
    projects: [devidian, website],
    members: [jane, john],
    tasks: [task, other],
  });
  return { api, task, other };
}

async function openPanel(path = "/projects/DEV/list?task=1", ref = "DEV-1") {
  renderApp(path);
  return within(await screen.findByRole("complementary", { name: `${ref} details` }, slow));
}

function press(name: string, scope: Pick<typeof screen, "getByRole"> = screen) {
  fireEvent.click(scope.getByRole("button", { name }));
}

async function choose(...names: string[]) {
  for (const name of names) {
    fireEvent.click(await screen.findByRole("menuitem", { name }));
  }
}

function openMenu(name: string, scope: Pick<typeof screen, "getByRole">) {
  fireEvent.pointerDown(scope.getByRole("button", { name }), { button: 0, ctrlKey: false });
}

describe("a task's panel", () => {
  it("makes a task public and private again", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    expect(panel.getByText("Visible to everyone in Devidian.")).toBeDefined();
    press("Make public", panel);
    expect(await panel.findByText("This task is visible to Company.")).toBeDefined();
    expect(api.tasks[0]?.isPublic).toBe(true);
    press("Make private", panel);
    expect(await panel.findByRole("button", { name: "Make public" })).toBeDefined();
  });

  it("likes a task and shares it with someone", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    press("Like", panel);
    expect(await panel.findByRole("button", { name: "Remove like" })).toBeDefined();
    press("Share", panel);
    const dialog = within(
      await screen.findByRole("dialog", { name: "Share Write the setup guide" }),
    );
    expect(dialog.getByRole("button", { name: "Invite" }).hasAttribute("disabled")).toBe(true);
    fireEvent.change(dialog.getByRole("combobox"), { target: { value: john.email } });
    fireEvent.click(await dialog.findByRole("option", { name: /John Doe/ }));
    expect(api.tasks[0]?.collaborators).toEqual([]);
    press("Invite", dialog);
    expect(await dialog.findByText(john.email)).toBeDefined();
    expect(dialog.getByRole("button", { name: "Remove John Doe" })).toBeDefined();
    await waitFor(() => {
      expect(api.tasks[0]?.collaborators.map((person) => person.id)).toEqual([john.id]);
    });
  });

  it("adds, removes and joins members from the faces in the header", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    const ids = () => api.tasks[0]?.collaborators.map(({ id }) => id);
    press("Task members", panel);
    const card = within(await screen.findByRole("dialog", { name: "Task members" }));
    const field = card.getByRole("combobox", { name: "Add members" });
    fireEvent.change(field, { target: { value: "john" } });
    await card.findByRole("option", { name: /John Doe/ });
    fireEvent.keyDown(field, { key: "Enter" });
    await waitFor(() => {
      expect(ids()).toEqual([john.id]);
    });
    fireEvent.keyDown(field, { key: "Backspace" });
    await waitFor(() => {
      expect(ids()).toEqual([]);
    });
    press("Join task", card);
    expect(await card.findByRole("button", { name: "Leave task" })).toBeDefined();
    expect(ids()).toEqual([jane.id]);
  });

  it("links a task it waits for and removes it again", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    press("Add dependencies", panel);
    fireEvent.click(await panel.findByRole("button", { name: /Record a video/ }));
    const link = await panel.findByRole("link", { name: "Record a video" });
    expect(link.getAttribute("href")).toBe("/tasks/DEV-2");
    press("Remove dependency on Record a video", panel);
    await waitFor(() => {
      expect(api.tasks[0]?.blockedBy).toEqual([]);
    });
  });

  it("turns a task into an approval and answers it", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    openMenu("More actions", panel);
    const convert = await screen.findByRole("menuitem", { name: "Convert to" });
    fireEvent.keyDown(convert, { key: "ArrowRight" });
    await choose("Approval");
    fireEvent.click(await panel.findByRole("button", { name: "Request changes" }));
    await waitFor(() => {
      expect(api.tasks[0]).toMatchObject({ approval: "changes_requested", completed: true });
    });
  });

  it("duplicates a task with what you ticked", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    openMenu("More actions", panel);
    await choose("Duplicate task");
    const dialog = within(await screen.findByRole("dialog", { name: "Duplicate task" }));
    fireEvent.click(dialog.getByRole("checkbox", { name: "Labels" }));
    press("Create new task", dialog);
    expect(await screen.findByDisplayValue("Duplicate of Write the setup guide")).toBeDefined();
    const sent = api.requests.find((request) => request.url.endsWith("/duplicate"));
    expect(sent?.body).toMatchObject({
      include: ["description", "assignees", "subtasks", "projects", "dependencies"],
    });
  });

  it("merges a duplicate and makes a follow-up", async () => {
    const { api, other } = setUp();
    api.tasks.push(fakeTask("ME", 3, "Water the plants"));
    const panel = await openPanel();
    openMenu("More actions", panel);
    await choose("Merge duplicate tasks");
    const search = await panel.findByRole("textbox", { name: "Find the task to keep" });
    await waitFor(() => {
      expect(document.activeElement).toBe(search);
    });
    expect(await panel.findByRole("button", { name: /^#3 ?Water the plants/ })).toBeDefined();
    fireEvent.click(await panel.findByRole("button", { name: /Record a video/ }));
    await waitFor(() => {
      const sent = api.requests.find((request) => request.url.endsWith("/merge"));
      expect(sent?.body).toEqual({ intoId: other.id });
    });
    openMenu("More actions", panel);
    await choose("Create follow-up task");
    expect(
      await screen.findByDisplayValue('Follow up on "Write the setup guide"', {}, slow),
    ).toBeDefined();
  });

  it("runs shortcuts while Tab is held", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    fireEvent.keyDown(document.body, { key: "h" });
    expect(panel.getByRole("button", { name: "Like" })).toBeDefined();
    fireEvent.keyDown(document.body, { key: "Tab" });
    fireEvent.keyDown(document.body, { key: "h" });
    fireEvent.keyDown(document.body, { key: "s" });
    fireEvent.keyUp(document.body, { key: "Tab" });
    expect(await panel.findByRole("button", { name: "Remove like" })).toBeDefined();
    expect(panel.getByRole("textbox", { name: "New subtask name" })).toBeDefined();
    expect(api.tasks[0]?.likes).toEqual([jane.id]);
  });

  it("sets a start date before the due date", async () => {
    const { api, task } = setUp();
    task.dueDate = "2031-05-20";
    const panel = await openPanel();
    press("Due date for DEV-1", panel);
    const picker = within(await screen.findByRole("dialog", { name: "Pick a due date for DEV-1" }));
    press("Start date", picker);
    press("12 May 2031", picker);
    await waitFor(() => {
      expect(api.tasks[0]).toMatchObject({ startDate: "2031-05-12", dueDate: "2031-05-20" });
    });
    const range = await panel.findByText("12 May 2031 – 20 May 2031");
    expect(range).toBeDefined();
  });
});
