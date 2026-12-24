import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { NoteProperty } from "@devidian/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const size: NoteProperty = { type: "number", name: "Size", value: 12 };
const done: NoteProperty = { type: "checkbox", name: "Clean", value: false };

async function openCage(properties: NoteProperty[], level: "editor" | "viewer" = "editor") {
  const cage = { ...fakeNote("Cage", "Big"), properties, level };
  const other = fakeNote("Other");
  other.properties = [{ type: "date", name: "Bought", value: "2026-01-02" }];
  const api = installFakeApi({ notes: [cage, other] });
  renderApp(`/vault?note=${cage.id}`);
  await screen.findByRole("textbox", { name: "Note name" }, slow).catch(() => undefined);
  const saved = async (expected: unknown[]) => {
    await waitFor(() => {
      expect(api.notes[0]?.properties).toEqual(expected);
    }, slow);
  };
  return { api, saved };
}

const section = () => within(screen.getByRole("region", { name: "Properties" }));

function openMenu(name: string) {
  fireEvent.pointerDown(section().getByRole("button", { name }), { button: 0, ctrlKey: false });
}

describe("properties of a note", () => {
  it("change where they are shown", async () => {
    const { api, saved } = await openCage([size, done]);
    const input = section().getByRole<HTMLInputElement>("textbox", { name: "Size" });
    fireEvent.change(input, { target: { value: "big" } });
    fireEvent.blur(input);
    expect(input.value).toBe("12");
    fireEvent.change(input, { target: { value: "13,5" } });
    fireEvent.blur(input);
    fireEvent.click(section().getByRole("checkbox", { name: "Clean" }));
    await saved([
      { ...size, value: 13.5 },
      { ...done, value: true },
    ]);
    const sent = api.requests.filter(({ url }) => url.endsWith("/properties"));
    expect(sent.at(-1)?.body).toMatchObject({ before: [{ ...size, value: 13.5 }, done] });
  });

  it("are added, with what other notes have to choose from", async () => {
    const { saved } = await openCage([]);
    fireEvent.click(section().getByRole("button", { name: "Add property" }));
    const panel = within(await screen.findByRole("dialog", { name: "Add property" }));
    fireEvent.click(panel.getByRole("button", { name: "Bought" }));
    await saved([{ type: "date", name: "Bought", value: null }]);
    fireEvent.click(section().getByRole("button", { name: "Add property" }));
    const again = within(await screen.findByRole("dialog", { name: "Add property" }));
    fireEvent.change(again.getByRole("textbox"), { target: { value: "Colours" } });
    fireEvent.click(again.getByRole("button", { name: "List" }));
    fireEvent.click(again.getByRole("button", { name: "Add" }));
    const colours = await section().findByRole("textbox", { name: "Colours" });
    fireEvent.change(colours, { target: { value: "purple" } });
    fireEvent.keyDown(colours, { key: "Enter" });
    await saved([
      { type: "date", name: "Bought", value: null },
      { type: "list", name: "Colours", value: ["purple"] },
    ]);
  });

  it("get another name or type, and go away", async () => {
    const { saved } = await openCage([size, done]);
    openMenu("Property Size");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
    const name = await section().findByRole("textbox", { name: "Name of Size" });
    fireEvent.change(name, { target: { value: "Width" } });
    fireEvent.blur(name);
    await saved([{ ...size, name: "Width" }, done]);
    openMenu("Property Clean");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await saved([{ ...size, name: "Width" }]);
  });

  it("take tags, which join the tags of the vault", async () => {
    await openCage([{ type: "tags", name: "tags", value: ["home"] }]);
    const input = section().getByRole("textbox", { name: "tags" });
    fireEvent.change(input, { target: { value: "#wheel" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByRole("button", { name: "Notes with #wheel, 1" }, slow)).toBeDefined();
  });

  it("are only to read without the right to edit", async () => {
    await openCage([size], "viewer");
    const shown = await screen.findByRole("region", { name: "Properties" }, slow);
    expect(shown.textContent).toBe("Size12");
    expect(within(shown).queryByRole("button")).toBeNull();
  });
});
