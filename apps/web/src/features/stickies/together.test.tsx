import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { applyUpdate, Doc, encodeStateAsUpdate, encodeStateVector } from "yjs";
import { fromBase64, toBase64 } from "../../lib/live/bytes.js";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { installFakeLive } from "../../testing/fake-live.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeStickyBoard, fakeStickyNote } from "../../testing/fake-stickies.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const john = { id: "0190b6a0-0000-7000-8000-00000000000a", name: "John Doe", image: null };

async function openBoard() {
  const live = installFakeLive();
  const note = fakeStickyNote("Hay");
  const board = fakeStickyBoard("Ideas", { notes: [note] });
  const api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    stickyBoards: [board],
  });
  renderApp(`/projects/DEV/stickies?board=${board.id}`);
  await screen.findByRole("article", { name: "Hay" }, slow);
  live.say({ type: "ready", id: "mine" });
  return { live, api, board, note };
}

it("shows who is typing in a note", async () => {
  const { live, board, note } = await openBoard();
  const place = `board:DEV:${board.id}`;
  const visitors = [
    { id: "mine", person: { ...john, id: testUser.id, name: testUser.name } },
    { id: "theirs", person: john, typing: note.id },
  ];
  live.say({ type: "visitors", place, visitors });
  expect(screen.getByRole("list", { name: "Typing" }).textContent).toContain("John Doe");
  fireEvent.doubleClick(screen.getByRole("article", { name: "Hay" }));
  await waitFor(() => {
    expect(live.sent).toContainEqual({ type: "typing", place, on: note.id });
  });
});

it("puts what two people type in a note together", async () => {
  const { live, api, note } = await openBoard();
  const place = `sticky:DEV:${note.id}`;
  fireEvent.doubleClick(screen.getByRole("article", { name: "Hay" }));
  const field = await screen.findByLabelText<HTMLTextAreaElement>("Text of the note");
  const theirs = new Doc();
  theirs.getText("text").insert(0, "Hay for John");
  const origin = "0190b6a0-0000-7000-8000-0000000000aa";
  live.say({ type: "joined", place, origin, update: toBase64(encodeStateAsUpdate(theirs)) });
  expect(field.value).toBe("Hay for John");

  fireEvent.change(field, { target: { value: "Fresh hay for John" } });
  const before = encodeStateVector(theirs);
  theirs.getText("text").insert(12, "!");
  live.say({ type: "write", place, update: toBase64(encodeStateAsUpdate(theirs, before)) });
  expect(field.value).toBe("Fresh hay for John!");
  for (const message of live.sent) {
    if (message.type === "write") {
      applyUpdate(theirs, fromBase64(message.update));
    }
  }
  expect(theirs.getText("text").toJSON()).toBe("Fresh hay for John!");
  fireEvent.blur(field);
  await waitFor(() => {
    expect(api.stickyBoards[0]?.notes[0]?.text).toBe("Fresh hay for John!");
  });
});
