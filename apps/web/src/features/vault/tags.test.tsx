import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const food = fakeNote("Food", "Hay #care/food and `#code`");
  const wheel = fakeNote("Wheel", "Spins #care");
  const water = fakeNote("Water", "Fresh");
  water.properties = [{ type: "tags", name: "tags", value: ["Drinks"] }];
  return { api: installFakeApi({ notes: [food, wheel, water] }), food, wheel, water };
}

const section = async () => within(await screen.findByRole("region", { name: "Tags" }, slow));
const tagRow = async (name: string) => (await section()).findByRole("button", { name }, slow);
const text = () => screen.findByRole("textbox", { name: "Note" }, slow);

function chip(tag: string) {
  const found = document.querySelector(`[data-tag="${tag}"]`);
  if (!found) {
    throw new Error(`No tag ${tag}`);
  }
  return found;
}

describe("tags in a vault", () => {
  it("are listed with the ones under them, and list their notes", async () => {
    setUp();
    renderApp("/vault");
    await tagRow("Notes with #care, 2");
    const rows = (await section()).getAllByRole("button").slice(1);
    expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
      "Notes with #care, 2",
      "Notes with #care/food, 1",
      "Notes with #Drinks, 1",
    ]);
    fireEvent.click(await tagRow("Notes with #care, 2"));
    const list = within(screen.getByRole("list", { name: "Notes with #care" }));
    expect(list.getAllByRole("button").map((row) => row.textContent)).toEqual(["Food", "Wheel"]);
    fireEvent.click(screen.getByRole("button", { name: "Show all notes" }));
    expect(screen.getByRole("button", { name: "Water" })).toBeDefined();
  });

  it("are found by typing one in the search", async () => {
    setUp();
    renderApp("/vault");
    await section();
    fireEvent.change(screen.getByRole("textbox", { name: "Search notes" }), {
      target: { value: "#drinks" },
    });
    const list = within(await screen.findByRole("list", { name: "Notes with #drinks" }));
    expect(list.getByRole("button", { name: "Water" })).toBeDefined();
  });

  it("open from the text, but not from code", async () => {
    const { food } = setUp();
    renderApp(`/vault?note=${food.id}`);
    await text();
    expect(document.querySelectorAll("[data-tag]")).toHaveLength(1);
    expect(chip("care/food").textContent).toBe("#care/food");
  });

  it("are suggested while typing, and listed once saved", async () => {
    const { api, wheel } = setUp();
    renderApp(`/vault?note=${wheel.id}`);
    write(await text(), " #dri");
    const options = within(await screen.findByRole("listbox", { name: "Tags to use" }));
    fireEvent.mouseDown(options.getByRole("option", { name: "Drinks" }));
    expect(chip("Drinks")).toBeDefined();
    expect(await tagRow("Notes with #Drinks, 2")).toBeDefined();
    expect(api.notes.find(({ id }) => id === wheel.id)?.content).toContain("#Drinks");
  });

  it("are still suggested after a pause while typing", async () => {
    const { api, wheel } = setUp();
    renderApp(`/vault?note=${wheel.id}`);
    write(await text(), " #dri");
    await waitFor(() => {
      expect(api.notes.find(({ id }) => id === wheel.id)?.content).toContain("#dri");
    }, slow);
    await tagRow("Notes with #dri, 1");
    const options = within(await screen.findByRole("listbox", { name: "Tags to use" }));
    expect(options.getAllByRole("option").map((option) => option.textContent)).toEqual(["Drinks"]);
  });

  it("get a new name in every note", async () => {
    const { api, food } = setUp();
    renderApp(`/vault?note=${food.id}`);
    await text();
    fireEvent.click(await tagRow("Notes with #care, 2"));
    fireEvent.click(screen.getByRole("button", { name: "Rename tag" }));
    const dialog = within(await screen.findByRole("dialog"));
    const input = dialog.getByRole("textbox", { name: "New name" });
    fireEvent.change(input, { target: { value: "two words" } });
    expect(dialog.getByRole("button", { name: "Rename" })).toHaveProperty("disabled", true);
    fireEvent.change(input, { target: { value: "home" } });
    fireEvent.click(dialog.getByRole("button", { name: "Rename" }));
    await waitFor(() => {
      expect(api.notes[0]?.content).toBe("Hay #home/food and `#code`");
    }, slow);
    await waitFor(() => {
      expect(chip("home/food")).toBeDefined();
    }, slow);
  });
});
