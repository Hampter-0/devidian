import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeFolder, fakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setUp() {
  const folder = fakeFolder("Cage");
  const api = installFakeApi({ folders: [folder], notes: [fakeNote("Food")] });
  renderApp("/vault");
  return { api, folder };
}

async function pickFrom(menu: string, item: string) {
  const button = await screen.findByRole("button", { name: menu }, slow);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

function pick(files: BlobPart[]) {
  const file = new File(files, "notes.zip", { type: "application/x-zip-compressed" });
  fireEvent.change(screen.getByLabelText("Zip with notes"), { target: { files: [file] } });
}

describe("importing notes", () => {
  it("puts them in a folder and says what was left out", async () => {
    const { api, folder } = setUp();
    await pickFrom("Actions for Cage", "Import notes here");
    const dialog = within(await screen.findByRole("dialog", { name: "Import notes into Cage" }));
    pick(["zip"]);
    expect(await dialog.findByText("Imported 1 note, 0 folders and 2 files.")).toBeDefined();
    expect(dialog.getByRole("list", { name: "Left out" }).textContent).toContain("img/unused.png");
    fireEvent.click(dialog.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.notes.at(-1)).toMatchObject({ title: "Imported", folderId: folder.id });
  });

  it("explains when a file can't be read", async () => {
    setUp();
    await pickFrom("Vault actions", "Import notes");
    await screen.findByRole("dialog", { name: "Import notes into this vault" });
    pick([]);
    expect(await screen.findByText(/isn't a zip that can be read/)).toBeDefined();
  });
});

describe("exporting a vault", () => {
  it("downloads a zip", async () => {
    setUp();
    const urls: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(
      this: HTMLAnchorElement,
    ) {
      urls.push(new URL(this.href).pathname);
    });
    await pickFrom("Vault actions", "Export as a zip");
    await waitFor(() => {
      expect(urls).toEqual(["/api/vault/export"]);
    });
  });
});
