import type { ShareLevel, Vault } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeComment, fakeFolder, fakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const care = { id: "4b0e3a52-3f5c-4f6e-9d0c-5a1f7a3a1a01", name: "Care", memberIds: [] };
const theirs: Vault["home"] = { kind: "own", id: "jane", name: "Jane Doe" };

function openMenu(name: string) {
  fireEvent.pointerDown(screen.getByRole("button", { name }), { button: 0, ctrlKey: false });
}

// One note of someone else's vault, shared at this level.
function sharedNote(level: ShareLevel) {
  const food = { ...fakeNote("Food", "Hay, see [[Secret]]"), level };
  const api = installFakeApi({
    notes: [food],
    vaultInfo: { id: "vault-2", home: theirs, full: false, level: null, settings: null },
    comments: [{ ...fakeComment("Yum", "Hampter"), canEdit: false, canDelete: false }],
  });
  renderApp(`/vault/shared/vault-2?note=${food.id}`);
  return api;
}

describe("sharing", () => {
  it("shares a note with a team, changes the level and stops again", async () => {
    const food = fakeNote("Food");
    const api = installFakeApi({ teams: [care], notes: [food] });
    renderApp(`/vault?note=${food.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Share note" }, slow));
    const dialog = within(await screen.findByRole("dialog", { name: "Share Food" }));
    expect(dialog.getByText(`${testUser.name} (you)`)).toBeDefined();
    const field = dialog.getByRole("combobox", { name: "Add people or teams" });
    fireEvent.change(field, { target: { value: "car" } });
    fireEvent.click(await dialog.findByRole("option", { name: /Care/ }));
    openMenu("Access: Viewer");
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Commenter" }));
    fireEvent.click(dialog.getByRole("button", { name: "Share" }));

    await screen.findByRole("button", { name: "Access of Care: Commenter" });
    expect(api.requests.find(({ method }) => method === "POST")?.body).toEqual({
      target: { noteId: food.id },
      personIds: [],
      teamIds: [care.id],
      level: "commenter",
    });
    openMenu("Access of Care: Commenter");
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Editor" }));
    await screen.findByRole("button", { name: "Access of Care: Editor" });
    openMenu("Access of Care: Editor");
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Remove access" }));
    await waitFor(() => {
      expect(api.shares).toEqual([]);
    });
  });

  it("shares folders and the vault, but not the company's vault", async () => {
    const folder = fakeFolder("Cage");
    const api = installFakeApi({ folders: [folder] });
    renderApp("/vault");
    await screen.findByRole("button", { name: "Cage" }, slow);
    openMenu("Actions for Cage");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Share" }));
    const dialog = await screen.findByRole("dialog", { name: "Share Cage" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    openMenu("Vault actions");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Share this vault" }));
    expect(await screen.findByRole("dialog", { name: "Share this vault" })).toBeDefined();
    cleanup();

    api.vaultInfo.home = { kind: "company", id: null, name: "Workspace" };
    renderApp("/vault/company");
    await screen.findByRole("button", { name: "Cage" }, slow);
    openMenu("Vault actions");
    await screen.findByRole("menuitem", { name: "Daily notes and templates" });
    expect(screen.queryByRole("menuitem", { name: "Share this vault" })).toBeNull();
  });
});

describe("what is shared with you", () => {
  it("is listed by vault and opens there", async () => {
    const food = fakeNote("Food");
    installFakeApi({
      notes: [food],
      vaultInfo: { id: "vault-2", home: theirs, full: false, level: null, settings: null },
      sharedVaults: [
        {
          id: "vault-2",
          home: theirs,
          whole: false,
          items: [{ kind: "note", id: food.id, name: "Food" }],
        },
      ],
    });
    renderApp("/vault/shared");
    const vault = within(await screen.findByRole("region", { name: "Jane Doe" }, slow));
    fireEvent.click(vault.getByRole("link", { name: "Food" }));
    expect(await screen.findByRole("article", { name: "Food" }, slow)).toBeDefined();
    expect(screen.getByText("Shared with you from the vault of Jane Doe.")).toBeDefined();
  });

  it("can only be read by a viewer", async () => {
    const api = sharedNote("viewer");
    const text = await screen.findByRole("textbox", { name: "Note" }, slow);
    expect(text.getAttribute("contenteditable")).toBe("false");
    expect(screen.getByText("You can only read this")).toBeDefined();
    expect(await screen.findByText("Yum")).toBeDefined();
    for (const name of ["New note", "Share note", "Comment", "Bold"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
    expect(screen.queryByRole("textbox", { name: "Note name" })).toBeNull();
    openMenu("Note actions");
    await screen.findByRole("menuitem", { name: "Copy link" });
    const items = screen.getAllByRole("menuitem").map((item) => item.textContent);
    expect(items).toEqual(["Show in graph", "To another vault", "Copy link"]);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    // A link to a note they can't see makes nothing.
    const link = document.querySelector("[data-note-link]");
    expect(link?.getAttribute("title")).toBeNull();
    const changes = api.requests.filter(({ method }) => method !== "GET");
    expect(changes.filter(({ url }) => url.startsWith("/api/vaults"))).toEqual([]);
  });

  it("takes comments of a commenter", async () => {
    const api = sharedNote("commenter");
    write(await screen.findByRole("textbox", { name: "Add a comment" }, slow), "More hay");
    fireEvent.click(await screen.findByRole("button", { name: "Comment" }));
    const comments = within(screen.getByRole("region", { name: "Comments" }));
    expect(await comments.findByText("More hay")).toBeDefined();
    expect(api.comments.map(({ text }) => text)).toEqual(["Yum", "More hay"]);
    expect(screen.queryByRole("button", { name: "Actions for the comment of Hampter" })).toBeNull();
    openMenu("Actions for the comment of Jane Doe");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await waitFor(() => {
      expect(api.comments).toHaveLength(1);
    });
  });

  it("can be written by an editor, not deleted", async () => {
    sharedNote("editor");
    const text = await screen.findByRole("textbox", { name: "Note" }, slow);
    expect(text.getAttribute("contenteditable")).toBe("true");
    openMenu("Note actions");
    await screen.findByRole("menuitem", { name: "Rename" });
    expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Duplicate" })).toBeNull();
  });

  it("sends you to your own vault when it is yours", async () => {
    const food = fakeNote("Food");
    installFakeApi({ notes: [food] });
    renderApp(`/vault/shared/vault-1?note=${food.id}`);
    expect(await screen.findByRole("textbox", { name: "Note name" }, slow)).toBeDefined();
    const tab = screen.getByRole("link", { name: "My vault" });
    expect(tab.dataset.status).toBe("active");
  });
});
