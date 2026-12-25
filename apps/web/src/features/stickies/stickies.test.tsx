import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeSprint } from "../../testing/fake-sprints.js";
import {
  fakeStickyBoard,
  fakeStickyNote,
  fakeStickySection,
  type FakeStickyBoard,
} from "../../testing/fake-stickies.js";
import { fakeTask } from "../../testing/fake-tasks.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function retro() {
  return fakeStickyBoard("Retro", {
    layout: "retro",
    sections: [fakeStickySection("Went well"), fakeStickySection("Actions", 680, true)],
    notes: [fakeStickyNote("The wheel spins"), fakeStickyNote("Buy hay", { x: 700, z: 2 })],
  });
}

function setUp(stickyBoards: FakeStickyBoard[], sprints = [fakeSprint("DEV", "Sprint 5")]) {
  return installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    sprints,
    stickyBoards,
  });
}

async function openBoard(board = retro(), sprints?: Parameters<typeof setUp>[1]) {
  const api = setUp([board], sprints);
  renderApp(`/projects/DEV/stickies?board=${board.id}`);
  const group = await screen.findByRole("group", { name: "Notes of Retro" }, slow);
  return { api, board, group };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const note = (name: string) => screen.getByRole("article", { name });

function selectAll(group: HTMLElement) {
  fireEvent.keyDown(group, { key: "a", ctrlKey: true });
}

describe("the boards of a project", () => {
  it("makes a board with a layout and opens it", async () => {
    const api = setUp([]);
    renderApp("/projects/DEV/stickies");
    expect(await screen.findByText("No boards yet", {}, slow)).toBeDefined();
    fireEvent.click(button("New board"));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Retro" } });
    fireEvent.click(screen.getByRole("radio", { name: /^Retro/ }));
    fireEvent.click(button("Create board"));
    expect(await screen.findByRole("group", { name: "Notes of Retro" }, slow)).toBeDefined();
    expect(api.stickyBoards).toMatchObject([{ name: "Retro", layout: "retro" }]);
  });

  it("renames and deletes a board", async () => {
    const api = setUp([retro()]);
    renderApp("/projects/DEV/stickies");
    const choose = async (name: string, action: string) => {
      const menu = await screen.findByRole("button", { name: `Actions for ${name}` }, slow);
      fireEvent.pointerDown(menu, { button: 0, ctrlKey: false });
      fireEvent.click(await screen.findByRole("menuitem", { name: action }));
    };
    await choose("Retro", "Rename");
    fireEvent.change(await screen.findByLabelText("Name"), { target: { value: "Look back" } });
    fireEvent.click(button("Save"));
    await choose("Look back", "Delete board");
    const dialog = await screen.findByRole("dialog", { name: "Delete Look back?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete board" }));
    expect(await screen.findByText("No boards yet")).toBeDefined();
    expect(api.stickyBoards).toEqual([]);
  });
});

describe("a sticky board", () => {
  it("adds a note, writes on it and undoes it in one step", async () => {
    const { api } = await openBoard();
    fireEvent.click(button("Add a note: Pink"));
    const field = await screen.findByLabelText("Text of the note");
    fireEvent.change(field, { target: { value: "More hay" } });
    fireEvent.blur(field);
    expect(note("More hay")).toBeDefined();
    await waitFor(() => {
      expect(api.stickyBoards[0]?.notes[2]).toMatchObject({ text: "More hay", color: "pink" });
    });
    fireEvent.click(button("Undo"));
    expect(screen.queryByRole("article", { name: "More hay" })).toBeNull();
    fireEvent.click(button("Redo"));
    expect(note("More hay")).toBeDefined();
  });

  it("throws a new note away when nothing is written on it", async () => {
    const { api } = await openBoard();
    fireEvent.click(button("Add a note: Yellow"));
    fireEvent.blur(await screen.findByLabelText("Text of the note"));
    await waitFor(() => {
      expect(api.requests.filter(({ url }) => url.endsWith("/changes"))).toHaveLength(2);
    });
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("recolours, copies and removes what is selected", async () => {
    const { api, group } = await openBoard();
    selectAll(group);
    fireEvent.click(button("Blue"));
    fireEvent.click(button("Duplicate"));
    expect(screen.getAllByRole("article")).toHaveLength(4);
    fireEvent.keyDown(group, { key: "Delete" });
    expect(screen.getAllByRole("article")).toHaveLength(2);
    await waitFor(() => {
      expect(api.stickyBoards[0]?.notes.map(({ color }) => color)).toEqual(["blue", "blue"]);
    });
  });

  it("moves the notes of a section along with it", async () => {
    const { api, board } = await openBoard();
    const grip = screen.getByDisplayValue("Went well").closest(".react-flow__node");
    if (!grip) {
      throw new Error("No section");
    }
    fireEvent.click(grip);
    fireEvent.keyDown(grip, { key: "ArrowRight" });
    await waitFor(() => {
      expect(api.stickyBoards[0]?.sections[0]?.x).toBeGreaterThan(0);
    });
    const [section] = api.stickyBoards[0]?.sections ?? [];
    const [wheel, hay] = api.stickyBoards[0]?.notes ?? [];
    expect(wheel?.x).toBe(20 + (section?.x ?? 0));
    expect(hay?.x).toBe(board.notes[1]?.x);
  });

  it("sends the actions of a retro to the next sprint", async () => {
    const { api } = await openBoard();
    fireEvent.click(button("To the sprint"));
    const dialog = await screen.findByRole("dialog", { name: "Make a task of this note" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Make task" }));
    expect(await screen.findByRole("link", { name: "DEV-1" })).toBeDefined();
    expect(api.tasks).toMatchObject([{ title: "Buy hay", sprint: { name: "Sprint 5" } }]);
    expect(screen.queryByRole("button", { name: "To the sprint" })).toBeNull();
  });

  it("makes the next sprint when there is none yet", async () => {
    const { api } = await openBoard(retro(), []);
    fireEvent.click(button("To the sprint"));
    const dialog = await screen.findByRole("dialog", { name: "Make a task of this note" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Make task" }));
    expect(await screen.findByRole("link", { name: "DEV-1" })).toBeDefined();
    expect(api.sprints).toHaveLength(1);
    expect(api.tasks[0]?.sprint?.id).toBe(api.sprints[0]?.id);
  });

  it("gives the colours of the project a name", async () => {
    const { api } = await openBoard();
    fireEvent.click(button("Colours of this project"));
    fireEvent.change(await screen.findByLabelText("Name of colour 1"), {
      target: { value: "Idea" },
    });
    fireEvent.click(button("Remove colour 6"));
    fireEvent.click(button("Save"));
    expect(await screen.findByRole("button", { name: "Add a note: Idea" })).toBeDefined();
    expect(api.stickyColors).toHaveLength(5);
  });

  it("shows what others do", async () => {
    const { api } = await openBoard();
    api.stickyBoards[0]?.notes.push(fakeStickyNote("From John"));
    expect(await screen.findByRole("article", { name: "From John" }, slow)).toBeDefined();
    api.stickyBoards = [];
    expect(await screen.findByText("This board was deleted.", {}, slow)).toBeDefined();
  });
});

describe("a task made from a note", () => {
  it("links back to the board", async () => {
    const task = fakeTask("DEV", 1, "Buy hay");
    const made = { projectKey: "DEV", number: 1, title: "Buy hay", completed: false };
    const board = fakeStickyBoard("Retro", { notes: [fakeStickyNote("Buy hay", { task: made })] });
    installFakeApi({
      projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
      tasks: [task],
      stickyBoards: [board],
    });
    renderApp("/tasks/DEV-1");
    const link = await screen.findByRole("link", { name: "From a note on Retro" }, slow);
    expect(link.getAttribute("href")).toContain(board.id);
  });
});
