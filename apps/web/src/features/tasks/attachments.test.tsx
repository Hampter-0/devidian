import { attachmentPath } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeFile } from "../../testing/fake-files.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { write } from "../../testing/rich-text.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "member");
const devidian = fakeProject("Devidian", "DEV", { memberIds: [jane.id, john.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function setUp(files: string[] = [], uploads: "working" | "waiting" | "failing" = "working") {
  const task = fakeTask("DEV", 1, "Feed the hampter");
  const api = installFakeApi({
    projects: [structuredClone(devidian)],
    members: [jane, john],
    tasks: [task],
    uploads,
  });
  const added = files.map((name) => fakeFile(api, task, john, `?name=${name}&place=task`));
  return { api, task, added };
}

async function openPanel() {
  renderApp("/projects/DEV/list?task=1");
  const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
  return { panel, inside: within(panel) };
}

const fileNamed = (name: string, size = 7) => new File(["h".repeat(size)], name);

// Fills in the browser's own window to choose files, which opens without showing here.
function choose(...files: File[]) {
  const input = document.querySelector("input[type=file]");
  expect(input).not.toBeNull();
  fireEvent.change(input as HTMLInputElement, { target: { files } });
}

function press(name: string, scope: Pick<typeof screen, "getByRole"> = screen) {
  fireEvent.click(scope.getByRole("button", { name }));
}

function transfer(files: File[], text = "") {
  const getData = (type: string) => ({ "text/plain": text })[type] ?? "";
  return { files, types: ["Files"], getData };
}

function openMenu(button: HTMLElement) {
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
}

describe("attachments on a task", () => {
  it("adds files with the button and shows them", async () => {
    const { api } = setUp();
    const { inside } = await openPanel();
    press("Add attachment", inside);
    choose(fileNamed("hampter.png"), fileNamed("manual.pdf"));
    const section = within(inside.getByRole("region", { name: "Attachments" }));
    expect(await section.findByRole("button", { name: "Open hampter.png" })).toBeDefined();
    expect(await section.findByRole("button", { name: "Open manual.pdf" })).toBeDefined();
    expect(section.getByText("PDF")).toBeDefined();
    // Among the comments too.
    const activity = within(inside.getByRole("region", { name: "Activity" }));
    expect(activity.getAllByText("added")).toHaveLength(2);
    expect(api.attachments.map(({ name }) => name)).toEqual(["hampter.png", "manual.pdf"]);
    expect(await screen.findAllByLabelText("2 attachments")).toBeDefined();
  });

  it("takes files dropped on the panel", async () => {
    const { api } = setUp();
    const { panel, inside } = await openPanel();
    const dataTransfer = transfer([fileNamed("notes.txt")]);
    fireEvent.dragOver(panel, { dataTransfer });
    expect(inside.getByText("Drop files to attach them to this task")).toBeDefined();
    fireEvent.drop(panel, { dataTransfer });
    expect(await inside.findAllByRole("button", { name: "Open notes.txt" })).toHaveLength(2);
    expect(api.attachments[0]?.place).toBe("task");
  });

  it("shows how far an upload is and stops it", async () => {
    const { api } = setUp([], "waiting");
    const { inside } = await openPanel();
    press("Add attachment", inside);
    choose(fileNamed("hampter.zip"));
    const bar = await inside.findByRole("progressbar", { name: "Uploading hampter.zip" });
    await waitFor(() => {
      expect(bar.getAttribute("aria-valuenow")).toBe("50");
    });
    press("Cancel hampter.zip", inside);
    expect(inside.queryByRole("progressbar")).toBeNull();
    expect(api.attachments).toEqual([]);
  });

  it("tries a failed upload again", async () => {
    const { api } = setUp([], "failing");
    const { inside } = await openPanel();
    press("Add attachment", inside);
    choose(fileNamed("hampter.zip"));
    expect((await inside.findByRole("alert")).textContent).toBe("Upload failed");
    api.uploads = "working";
    press("Try hampter.zip again", inside);
    expect(await inside.findAllByRole("button", { name: "Open hampter.zip" })).toHaveLength(2);
    expect(inside.queryByRole("alert")).toBeNull();
  });

  it("refuses a file over the limit without sending it", async () => {
    const { api } = setUp();
    const { inside } = await openPanel();
    press("Add attachment", inside);
    choose(fileNamed("huge.zip", 1024 * 1024 + 1));
    expect((await inside.findByRole("alert")).textContent).toBe("Larger than 1 MB");
    expect(inside.queryByRole("button", { name: "Try huge.zip again" })).toBeNull();
    expect(api.requests.some(({ url }) => url.includes("huge.zip"))).toBe(false);
  });

  it("asks before it deletes a file", async () => {
    const { api } = setUp(["hampter.png"]);
    const { inside } = await openPanel();
    const section = within(inside.getByRole("region", { name: "Attachments" }));
    openMenu(await section.findByRole("button", { name: "Options for hampter.png" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete attachment" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(inside.queryByRole("button", { name: "Open hampter.png" })).toBeNull();
    });
    expect(api.attachments).toEqual([]);
  });

  it("pages through files in the viewer", async () => {
    setUp(["one.png", "two.pdf", "three.zip"]);
    const { inside } = await openPanel();
    const section = within(inside.getByRole("region", { name: "Attachments" }));
    fireEvent.click(await section.findByRole("button", { name: "Open one.png" }));
    let viewer = await screen.findByRole("dialog", { name: "one.png" });
    expect(within(viewer).getByRole("img", { name: "one.png" })).toBeDefined();
    press("Next file", within(viewer));
    viewer = await screen.findByRole("dialog", { name: "two.pdf" });
    expect(
      within(viewer)
        .getAllByTitle("two.pdf")
        .some(({ tagName }) => tagName === "IFRAME"),
    ).toBe(true);
    fireEvent.keyDown(viewer, { key: "ArrowRight" });
    viewer = await screen.findByRole("dialog", { name: "three.zip" });
    expect(within(viewer).getByText("This file has no preview")).toBeDefined();
    press("Show one.png", within(viewer));
    viewer = await screen.findByRole("dialog", { name: "one.png" });
    fireEvent.keyDown(viewer, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(screen.getByRole("complementary", { name: "DEV-1 details" })).toBeDefined();
  });
});

describe("files in texts", () => {
  it("sends a comment with only a file", async () => {
    const { api, task } = setUp();
    const { inside } = await openPanel();
    const send = inside.getByRole("button", { name: "Comment" });
    expect(send).toHaveProperty("disabled", true);
    press("Add files", inside);
    choose(fileNamed("list.txt"));
    const drafts = within(await inside.findByRole("list", { name: "Files to send" }));
    expect(await drafts.findByRole("button", { name: "Remove list.txt" })).toBeDefined();
    fireEvent.click(send);
    expect(await inside.findAllByRole("button", { name: "Open list.txt" })).toHaveLength(2);
    expect(inside.queryByRole("list", { name: "Files to send" })).toBeNull();
    expect(api.stories[task.id]).toMatchObject([{ kind: "comment", text: "" }]);
  });

  it("takes a file off a comment that isn't sent yet", async () => {
    const { api } = setUp();
    const { inside } = await openPanel();
    fireEvent.drop(inside.getByRole("textbox", { name: "Comment" }), {
      dataTransfer: transfer([fileNamed("list.txt")]),
    });
    fireEvent.click(await inside.findByRole("button", { name: "Remove list.txt" }));
    expect(inside.queryByRole("list", { name: "Files to send" })).toBeNull();
    await waitFor(() => {
      expect(api.attachments).toEqual([]);
    });
  });

  it("puts a pasted image in the description and saves it", async () => {
    const { api, task } = setUp();
    const { inside } = await openPanel();
    const box = inside.getByRole("textbox", { name: "Description" });
    write(box, "Look:");
    fireEvent.paste(box, { clipboardData: transfer([fileNamed("cage.png")]) });
    expect(await within(box).findByRole("img", { name: "cage.png" })).toBeDefined();
    const [file] = api.attachments;
    expect(file?.place).toBe("inline");
    await waitFor(() => {
      expect(task.description).toBe(`Look:\n\n![cage.png](${attachmentPath(file?.id ?? "")})`);
    });
    // It isn't one of the attachments.
    expect(inside.queryByRole("button", { name: "Open cage.png" })).toBeNull();
  });

  it("pastes text rather than the picture a spreadsheet adds to it", async () => {
    const { api } = setUp();
    const { inside } = await openPanel();
    fireEvent.paste(inside.getByRole("textbox", { name: "Description" }), {
      clipboardData: transfer([fileNamed("image.png")], "1\t2"),
    });
    expect(api.requests.some(({ method }) => method === "POST")).toBe(false);
  });
});

describe("images on cards", () => {
  async function openCardMenu(...names: string[]) {
    fireEvent.contextMenu(await screen.findByText("Feed the hampter", {}, slow));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Card image" }));
    for (const name of names) {
      fireEvent.click(await screen.findByRole("menuitem", { name }));
    }
  }

  it("shows the newest image on all cards of the board", async () => {
    const { api } = setUp(["one.png", "two.png"]);
    renderApp("/projects/DEV/board");
    await openCardMenu("Show most recent image");
    expect(screen.queryByRole("img", { name: "two.png" })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "All cards" }));
    expect(await screen.findByRole("img", { name: "two.png" })).toBeDefined();
    expect(api.projects[0]?.cardImages).toBe(true);
  });

  it("picks an image for one card and hides it again", async () => {
    const { task, added } = setUp(["one.png", "two.png"]);
    renderApp("/projects/DEV/board");
    await openCardMenu("one.png");
    expect(await screen.findByRole("img", { name: "one.png" })).toBeDefined();
    expect(task.cardImage).toBe(added[0]?.id);
    await openCardMenu("Hide card image");
    fireEvent.click(await screen.findByRole("button", { name: "This card" }));
    await waitFor(() => {
      expect(screen.queryByRole("img", { name: "one.png" })).toBeNull();
    });
    expect(task.cardImage).toBe("hidden");
  });

  it("adds a new image to a card", async () => {
    const { task, api } = setUp();
    renderApp("/projects/DEV/board");
    await openCardMenu("Add card image…");
    await waitFor(() => {
      choose(fileNamed("new.png"));
    });
    expect(await screen.findByRole("img", { name: "new.png" })).toBeDefined();
    expect(task.cardImage).toBe(api.attachments[0]?.id);
  });
});
