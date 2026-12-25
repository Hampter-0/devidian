import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../../testing/fake-api.js";
import { fakeSeat } from "../../../../testing/fake-poker.js";
import { fakeProject } from "../../../../testing/fake-projects.js";
import { fakeTask } from "../../../../testing/fake-tasks.js";
import { resultOf } from "./poker-result.js";

const john = { id: crypto.randomUUID(), name: "John Doe" };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open() {
  const api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    tasks: [
      fakeTask("DEV", 1, "Clean the cage"),
      fakeTask("DEV", 2, "Buy hay"),
      { ...fakeTask("DEV", 3, "Done deal"), estimate: 5 },
    ],
  });
  api.poker.seats.push(fakeSeat(john));
  renderApp("/projects/DEV/sprints?view=poker");
  await screen.findByText("Pick a task to estimate", {}, slow);
  return api;
}

const queue = () => within(screen.getByRole("region", { name: "Tasks to estimate" }));
const john_ = () => {
  const item = within(screen.getByRole("list", { name: "At the table" })).getByText("John Doe");
  return within(item.closest("li") ?? item);
};

describe("planning poker", () => {
  it("goes from picking a task to its estimate and the next one", async () => {
    const api = await open();
    expect(queue().queryByText("Done deal")).toBeNull();
    fireEvent.click(queue().getByText("Clean the cage"));
    expect(await screen.findByRole("heading", { name: "Clean the cage" })).toBeDefined();
    expect(screen.getByText("0 of 2 ready")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Card 3" }));
    expect(await screen.findByText("1 of 2 ready")).toBeDefined();
    api.poker.seats[1] = fakeSeat(john, "8");
    expect(await screen.findByText("2 of 2 ready", {}, slow)).toBeDefined();
    expect(john_().queryByText("8")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Turn the cards" }));
    expect(await screen.findByText(/From 3 to 8, on average 5.5/)).toBeDefined();
    expect(john_().getByText("8")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Save as 5 points" }));
    expect(await screen.findByRole("heading", { name: "Buy hay" })).toBeDefined();
    expect(api.tasks[0]?.estimate).toBe(5);
    expect(api.poker).toMatchObject({ taskId: api.tasks[1]?.id, revealed: false });
  });

  it("takes a card back and changes the deck", async () => {
    const api = await open();
    fireEvent.click(queue().getByText("Buy hay"));
    const card = await screen.findByRole("button", { name: "Card 5" });
    fireEvent.click(card);
    await waitFor(() => {
      expect(card.getAttribute("aria-pressed")).toBe("true");
    });
    fireEvent.click(card);
    await waitFor(() => {
      expect(card.getAttribute("aria-pressed")).toBe("false");
    });
    fireEvent.click(screen.getByRole("button", { name: "T-shirts" }));
    expect(await screen.findByRole("button", { name: "Card XL" })).toBeDefined();
    expect(api.poker.deck).toBe("shirts");
  });
});

describe("what the cards say", () => {
  const seats = (...cards: string[]) => cards.map((card) => fakeSeat(john, card));

  it("counts only cards with points and rounds up to a card", () => {
    expect(resultOf({ deck: "points", seats: seats("3", "5", "?", "break") })).toEqual({
      lowest: 3,
      highest: 5,
      average: 4,
      suggested: 5,
      agreed: false,
    });
    expect(resultOf({ deck: "points", seats: seats("0", "0") })).toMatchObject({
      suggested: 0,
      agreed: true,
    });
    expect(resultOf({ deck: "shirts", seats: seats("L") })?.suggested).toBe(5);
    expect(resultOf({ deck: "points", seats: seats("?") })).toBeUndefined();
  });
});
