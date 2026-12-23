import { attachmentPath } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote } from "../../testing/fake-vault.js";

const ID = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-000000000002";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function openNote(content: string) {
  const note = fakeNote("Food", content);
  const other = fakeNote("Plan");
  const api = installFakeApi({ notes: [note, other] });
  renderApp(`/vault?note=${note.id}`);
  const text = await screen.findByRole("textbox", { name: "Note" }, slow);
  return { api, note, text };
}

function paste(box: HTMLElement, ...names: string[]) {
  const files = names.map((name) => new File(["hampter"], name));
  fireEvent.paste(box, { clipboardData: { files, getData: () => "", types: ["Files"] } });
}

describe("a note", () => {
  it("ticks a box and saves it", async () => {
    const { note } = await openNote("- [ ] Hay\n- [ ] Seeds");
    fireEvent.click(await screen.findByRole("checkbox", { name: "Seeds" }));
    await waitFor(() => {
      expect(note.content).toBe("- [ ] Hay\n- [x] Seeds");
    }, slow);
  });

  it("puts images and files in the text", async () => {
    const { api, note, text } = await openNote("");
    paste(text, "cage.png", "plan.pdf");
    await waitFor(() => {
      expect(note.content).toMatch(/!\[cage\.png\]\(.+\)\n\n!\[plan\.pdf\]\(.+\)/);
    }, slow);
    expect(within(text).getByRole("img", { name: "cage.png" })).toBeDefined();
    expect(within(text).getByText("plan.pdf").dataset.label).toBe("PDF");
    const uploads = api.requests.filter(({ url }) => url.startsWith("/api/vault/files?"));
    expect(uploads.map(({ url }) => url.split("name=")[1])).toEqual(["cage.png", "plan.pdf"]);
  });

  it("takes files that are dropped beside the text", async () => {
    const { note } = await openNote("Hay");
    const files = [new File(["hampter"], "plan.pdf")];
    fireEvent.drop(screen.getByRole("region", { name: "Backlinks" }), {
      dataTransfer: { files, types: ["Files"] },
    });
    await waitFor(() => {
      expect(note.content).toMatch(/^Hay\n\n!\[plan\.pdf\]/);
    }, slow);
  });

  it("shows the files one after the other", async () => {
    const { text } = await openNote(
      `![cage.png](${attachmentPath(ID)})\n\n![plan.pdf](${attachmentPath(OTHER)})`,
    );
    const card = within(text).getByText("plan.pdf");
    fireEvent.click(card);
    const viewer = await screen.findByRole("dialog", { name: "plan.pdf" });
    fireEvent.keyDown(viewer, { key: "ArrowRight" });
    expect(await screen.findByRole("dialog", { name: "cage.png" })).toBeDefined();
  });

  it("asks before leaving when a file is still on its way", async () => {
    const { api, text } = await openNote("");
    api.uploads = "waiting";
    paste(text, "cage.png");
    expect(await screen.findByRole("progressbar", { name: "Uploading cage.png" })).toBeDefined();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Plan" }));
    await waitFor(() => {
      expect(confirm).toHaveBeenCalled();
    });
    expect(screen.getByRole("textbox", { name: "Note name" })).toHaveProperty("value", "Food");
  });

  it("tells when an upload fails", async () => {
    const { api, text } = await openNote("");
    api.uploads = "failing";
    paste(text, "cage.png");
    expect(await screen.findByText("Upload failed")).toBeDefined();
    api.uploads = "working";
    fireEvent.click(screen.getByRole("button", { name: "Try cage.png again" }));
    expect(await within(text).findByRole("img", { name: "cage.png" })).toBeDefined();
  });
});
