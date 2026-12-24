import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../../testing/fake-api.js";
import { fakeNote } from "../../../testing/fake-vault.js";
import "../../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const food = fakeNote("Food", "Hay #care");
  const plan = fakeNote("Plan", "[[Food]] and a [[Wheel]]");
  const loose = fakeNote("Loose");
  return { api: installFakeApi({ notes: [food, plan, loose] }), food, plan };
}

const graph = async () =>
  within(await screen.findByRole("group", { name: "Graph of notes" }, slow));
const names = async () =>
  (await graph()).getAllByRole("button").map((node) => node.getAttribute("aria-label"));

function click(node: HTMLElement) {
  fireEvent.pointerDown(node, { button: 0 });
  fireEvent.pointerUp(node);
}

const title = () => screen.findByRole<HTMLInputElement>("textbox", { name: "Note name" }, slow);

describe("the graph of a vault", () => {
  it("opens from the vault and opens a note", async () => {
    setUp();
    renderApp("/vault");
    fireEvent.click(await screen.findByRole("button", { name: "Open graph" }, slow));
    expect((await names()).sort()).toEqual(["Food", "Loose", "Plan", "Wheel, not made yet"]);
    click((await graph()).getByRole("button", { name: "Food" }));
    expect((await title()).value).toBe("Food");
  });

  it("makes a note that wasn't there", async () => {
    const { api } = setUp();
    renderApp("/vault?graph=all");
    click((await graph()).getByRole("button", { name: "Wheel, not made yet" }));
    expect((await title()).value).toBe("Wheel");
    expect(api.notes.at(-1)?.title).toBe("Wheel");
  });

  it("shows what is chosen, also the next time", async () => {
    setUp();
    renderApp("/vault?graph=all");
    await graph();
    fireEvent.click(screen.getByRole("button", { name: "What to show" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Tags" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Notes without links" }));
    cleanup();
    renderApp("/vault?graph=all");
    expect((await names()).sort()).toEqual(["#care", "Food", "Plan", "Wheel, not made yet"]);
    click((await graph()).getByRole("button", { name: "#care" }));
    expect(await screen.findByRole("list", { name: "Notes with #care" })).toBeDefined();
  });

  it("goes around one note", async () => {
    const { food } = setUp();
    renderApp(`/vault?note=${food.id}`);
    await title();
    const actions = screen.getByRole("button", { name: "Note actions" });
    fireEvent.pointerDown(actions, { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Show in graph" }));
    expect(await screen.findByRole("heading", { name: "Around Food" }, slow)).toBeDefined();
    expect((await names()).sort()).toEqual(["Food", "Plan"]);
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    await waitFor(async () => {
      expect(await names()).toHaveLength(3);
    });
    fireEvent.click(screen.getByRole("button", { name: "Whole vault" }));
    expect(await screen.findByRole("heading", { name: "Graph" }, slow)).toBeDefined();
  });
});
