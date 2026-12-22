import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { rewrite, write } from "../../testing/rich-text.js";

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

describe("comments on a task", () => {
  it("adds, edits and deletes a comment", async () => {
    const { api, task } = setUp();
    const panel = await openPanel();
    write(panel.getByRole("textbox", { name: "Comment" }), "See [the docs](https://example.com)");
    press("Comment", panel);
    expect(await panel.findByRole("link", { name: "the docs" })).toBeDefined();

    openMenu("Comment actions", panel);
    await choose("Edit comment");
    rewrite(await panel.findByRole("textbox", { name: "Edit comment" }), "Done");
    press("Save", panel);
    expect(await panel.findByText("Done")).toBeDefined();

    openMenu("Comment actions", panel);
    await choose("Delete comment");
    await waitFor(() => {
      expect(api.stories[task.id]).toEqual([]);
    });
  });

  it("replies under a comment, answers it with an emoji and pins it", async () => {
    const { api, task } = setUp();
    const panel = await openPanel();
    const type = (name: string, value: string) => {
      write(panel.getByRole("textbox", { name }), value);
    };
    type("Comment", "Which colour?");
    press("Comment", panel);
    fireEvent.click(await panel.findByRole("button", { name: "Reply" }));
    type("Reply", "Purple");
    fireEvent.keyDown(panel.getByRole("textbox", { name: "Reply" }), {
      key: "Enter",
      ctrlKey: true,
    });
    expect(await panel.findByText("Purple")).toBeDefined();
    const [first, reply] = api.stories[task.id] ?? [];
    expect(reply?.parentId).toBe(first?.id);
    expect(panel.queryByRole("textbox", { name: "Reply" })).toBeNull();

    const thumbs = () => panel.getAllByRole("button", { name: "React with 👍" });
    const [quick] = thumbs();
    fireEvent.click(quick ?? document.body);
    await waitFor(() => {
      expect(first?.reactions).toEqual([{ emoji: "👍", userIds: [jane.id] }]);
    });
    await waitFor(() => {
      expect(thumbs()[0]?.getAttribute("aria-pressed")).toBe("true");
    });

    const [actions] = panel.getAllByRole("button", { name: "Comment actions" });
    fireEvent.pointerDown(actions ?? document.body, { button: 0, ctrlKey: false });
    await choose("Pin to top");
    const pinned = within(await panel.findByRole("listitem", { name: "Pinned comment" }));
    expect(pinned.getByText("Which colour?")).toBeDefined();
  });

  it("names a teammate with @ and shows how many comments a task has", async () => {
    const { api, task } = setUp();
    const panel = await openPanel();
    const box = panel.getByRole("textbox", { name: "Comment" });
    write(box, "Ask @jo");
    expect(await screen.findByRole("option", { name: /John Doe/ })).toBeDefined();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(box.textContent).toBe("Ask @John Doe ");
    press("Comment", panel);
    expect(await panel.findByText("@John Doe")).toBeDefined();
    expect(api.stories[task.id]?.[0]?.text).toBe("Ask @John Doe");
    expect(await screen.findByLabelText("1 comment")).toBeDefined();
  });

  it("puts a picked emoji in the comment", async () => {
    setUp();
    const panel = await openPanel();
    press("Add emoji", panel);
    const picker = within(await screen.findByRole("dialog", { name: "Insert" }));
    fireEvent.change(picker.getByRole("textbox"), { target: { value: "rocket" } });
    fireEvent.click(await picker.findByRole("button", { name: "rocket" }, slow));
    expect(await panel.findByText("🚀")).toBeDefined();
  });
});
