import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { prosemirrorJSONToYXmlFragment } from "@tiptap/y-tiptap";
import { getSchema } from "@tiptap/core";
import { afterEach, expect, it, vi } from "vitest";
import { applyUpdate, Doc, encodeStateAsUpdate, encodeStateVector } from "yjs";
import { RICH_TEXT } from "../../components/ui/rich-text/extensions.js";
import { parseMarkdown } from "../../components/ui/rich-text/markdown.js";
import { fromBase64, toBase64 } from "../../lib/live/bytes.js";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { installFakeLive } from "../../testing/fake-live.js";
import { fakeNote } from "../../testing/fake-vault.js";
import { rewrite } from "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const origin = "0190b6a0-0000-7000-8000-0000000000aa";
const box = () => screen.findByRole("textbox", { name: "Note" }, slow);

// Someone else on the other side of the line, with a document of their own.
async function setUp() {
  const live = installFakeLive();
  const note = fakeNote("Food", "Hay");
  const api = installFakeApi({ notes: [note] });
  const place = `note:${note.id}`;
  renderApp(`/vault?note=${note.id}`);
  await screen.findByRole("region", { name: "Notes" }, slow);
  live.say({ type: "ready", id: "mine" });
  await waitFor(() => {
    expect(live.sent.some(({ type }) => type === "join")).toBe(true);
  });
  live.say({ type: "joined", place, origin, update: null });
  const theirs = new Doc();
  const hear = () => {
    for (const message of live.sent.splice(0)) {
      if (message.type === "write") {
        applyUpdate(theirs, fromBase64(message.update));
      }
    }
  };
  hear();
  const type = (markdown: string) => {
    const before = encodeStateVector(theirs);
    const content = parseMarkdown(markdown);
    prosemirrorJSONToYXmlFragment(getSchema(RICH_TEXT), content, theirs.getXmlFragment("text"));
    const update = toBase64(encodeStateAsUpdate(theirs, before));
    live.say({ type: "write", place, update });
  };
  const text = () => theirs.getXmlFragment("text").toJSON();
  return { live, api, note, place, theirs, hear, type, text };
}

it("puts the saved text in once, and shows what someone else types without saving it", async () => {
  const { api, type, text } = await setUp();
  expect(text()).toContain("Hay");
  type("Hay and seeds");
  await waitFor(async () => {
    expect((await box()).textContent).toBe("Hay and seeds");
  });
  await act(() => new Promise((resolve) => setTimeout(resolve, 1200)));
  expect(api.notes[0]?.content).toBe("Hay");
});

it("sends what you type along and saves it", async () => {
  const { api, hear, text, theirs } = await setUp();
  rewrite(await box(), "Hay and water");
  await waitFor(() => {
    expect(api.notes[0]?.content).toBe("Hay and water");
  }, slow);
  hear();
  expect(text()).toContain("Hay and water");
  expect(theirs.getMap("versions").get("version")).toBe(2);
});

it("goes on when someone else in the note saved first", async () => {
  const { api, live, place, theirs, hear } = await setUp();
  Object.assign(api.notes[0] ?? {}, { version: 2, content: "Hay!" });
  rewrite(await box(), "Hay and water");
  await act(() => new Promise((resolve) => setTimeout(resolve, 900)));
  hear();
  const before = encodeStateVector(theirs);
  theirs.getMap("versions").set("version", 2);
  live.say({ type: "write", place, update: toBase64(encodeStateAsUpdate(theirs, before)) });
  await waitFor(() => {
    expect(api.notes[0]?.content).toBe("Hay and water");
  }, slow);
  expect(screen.queryByText(/changed somewhere else/)).toBeNull();
});

it("brings in what was changed without opening the note", async () => {
  const { live, api } = await setUp();
  Object.assign(api.notes[0] ?? {}, { version: 5, content: "Straw" });
  live.say({ type: "changed", place: "vaults", taskIds: [] });
  await waitFor(async () => {
    expect((await box()).textContent).toBe("Straw");
  }, slow);
});

it("asks about what you wrote alone when the others have another text", async () => {
  const { live, place, api } = await setUp();
  rewrite(await box(), "My own words");
  const other = new Doc();
  const content = parseMarkdown("Their words");
  prosemirrorJSONToYXmlFragment(getSchema(RICH_TEXT), content, other.getXmlFragment("text"));
  other.getMap("versions").set("version", 1);
  const update = toBase64(encodeStateAsUpdate(other));
  live.say({ type: "joined", place, origin: "0190b6a0-0000-7000-8000-0000000000bb", update });
  expect(await screen.findByText(/changed somewhere else/, {}, slow)).toBeDefined();
  expect((await box()).textContent).toBe("Their words");
  fireEvent.click(screen.getByRole("button", { name: "Keep mine" }));
  await waitFor(() => {
    expect(api.notes[0]?.content).toBe("My own words");
  }, slow);
});
