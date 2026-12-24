import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeFolder, fakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const care = fakeFolder("Care");
  const food = fakeNote("Food");
  const api = installFakeApi({
    teams: [
      { id: "care", name: "Carers", memberIds: [testUser.id] },
      { id: "sales", name: "Sales", memberIds: [] },
    ],
    projects: [fakeProject("Devidian", "DEV")],
    folders: [care],
    notes: [food, fakeNote("Water")],
  });
  api.vaultInfo.id = crypto.randomUUID();
  api.vaultInfo.home = { kind: "own", id: testUser.id, name: testUser.name };
  const sent = () => api.requests.find(({ url }) => url.endsWith("/transfer"));
  return { api, care, food, sent };
}

async function openDialog(name: string) {
  const button = await screen.findByRole("button", { name: `Actions for ${name}` }, slow);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  fireEvent.click(await screen.findByRole("menuitem", { name: "To another vault" }));
  const dialog = await screen.findByRole("dialog", { name: `Take ${name} to another vault` });
  await within(dialog).findByLabelText("Folder");
  return within(dialog);
}

const labels = (select: HTMLElement) =>
  within(select)
    .getAllByRole("option")
    .map((option) => option.textContent);

describe("taking something to another vault", () => {
  it("offers the other vaults and moves the open note to a folder there", async () => {
    const { api, care, food, sent } = setUp();
    const router = renderApp(`/vault?note=${food.id}`);
    await screen.findByRole("article", { name: "Food" }, slow);
    const dialog = await openDialog("Food");
    const vaults = dialog.getByLabelText("Vault");
    expect(labels(vaults)).toEqual([api.workspace.name, "Carers (team)", "Devidian (project)"]);
    fireEvent.change(vaults, { target: { value: "/api/projects/DEV/vault" } });
    const folder = await dialog.findByLabelText("Folder");
    expect(labels(folder)).toEqual(["Top of the vault", "Care"]);
    fireEvent.change(folder, { target: { value: care.id } });
    fireEvent.click(dialog.getByRole("button", { name: "Move" }));

    expect(await screen.findByText("Moved Food to Devidian (project)")).toBeDefined();
    expect(sent()).toMatchObject({
      url: `/api/vault/notes/${food.id}/transfer`,
      body: { vaultId: api.vaultInfo.id, folderId: care.id, copy: false },
    });
    expect(router.state.location.search).toEqual({});
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Food" })).toBeNull();
    });
  });

  it("copies a folder", async () => {
    const { api, care, sent } = setUp();
    renderApp("/vault");
    const dialog = await openDialog("Care");
    fireEvent.click(dialog.getByRole("button", { name: "Copy" }));
    expect(await screen.findByText(`Copied Care to ${api.workspace.name}`)).toBeDefined();
    expect(sent()).toMatchObject({
      url: `/api/vault/folders/${care.id}/transfer`,
      body: { folderId: null, copy: true },
    });
    expect(screen.getByRole("button", { name: "Care" })).toBeDefined();
  });

  it("only copies what you can't take away, and says when a vault is read-only", async () => {
    const { api, food } = setUp();
    food.level = "viewer";
    api.vaultInfo.level = "viewer";
    api.vaultInfo.full = false;
    api.folders = [];
    renderApp("/vault");
    const button = await screen.findByRole("button", { name: "Actions for Food" }, slow);
    fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: "To another vault" }));
    expect(await screen.findByText(/You can only read this vault/)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Move" })).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Copy" }).disabled).toBe(true);
  });
});
