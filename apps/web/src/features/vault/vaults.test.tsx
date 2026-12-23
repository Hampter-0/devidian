import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const care = { id: "care", name: "Care", memberIds: [testUser.id] };
const sales = { id: "sales", name: "Sales", memberIds: [] };

function setUp() {
  return installFakeApi({ teams: [care, sales], notes: [fakeNote("Food")] });
}

const tabs = () => within(screen.getByRole("navigation", { name: "Vaults" }));
const activeTab = () =>
  tabs()
    .getAllByRole("link")
    .filter((link) => link.dataset.status === "active")
    .map((link) => link.textContent);

async function openNote() {
  fireEvent.click(await screen.findByRole("button", { name: "Food" }, slow));
  expect(await screen.findByRole("article", { name: "Food" }, slow)).toBeDefined();
}

describe("the vaults", () => {
  it("has your own, the workspace's and those of your teams", async () => {
    const { workspace, requests } = setUp();
    renderApp("/vault");
    await openNote();
    expect(activeTab()).toEqual(["My vault"]);
    expect(tabs().queryByRole("link", { name: "Sales" })).toBeNull();

    fireEvent.click(tabs().getByRole("link", { name: workspace.name }));
    expect(
      await screen.findByText("Notes everyone in the workspace can see and change."),
    ).toBeDefined();
    await openNote();
    expect(activeTab()).toEqual([workspace.name]);

    fireEvent.click(tabs().getByRole("link", { name: "Care" }));
    expect(
      await screen.findByText("Notes everyone in this team can see and change."),
    ).toBeDefined();
    await openNote();
    expect(activeTab()).toEqual(["Care"]);
    const asked = requests.map(({ url }) => url);
    expect(asked).toContain("/api/company/vault");
    expect(asked).toContain("/api/teams/care/vault");
  });

  it("doesn't open the vault of a team you aren't in", async () => {
    const { requests } = setUp();
    renderApp("/vault/teams/sales");
    expect(await screen.findByText(/not found/i, {}, slow)).toBeDefined();
    expect(requests.some(({ url }) => url.includes("sales/vault"))).toBe(false);
  });
});
