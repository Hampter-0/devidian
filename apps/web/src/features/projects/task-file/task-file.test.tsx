import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../../testing/fake-api.js";
import { fakeProject } from "../../../testing/fake-projects.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openImport() {
  const api = installFakeApi({ projects: [fakeProject("Devidian", "DEV")] });
  const router = renderApp("/projects/DEV/settings");
  fireEvent.click(await screen.findByRole("button", { name: "Import tasks" }, slow));
  const dialog = within(await screen.findByRole("dialog", { name: "Import tasks" }));
  const pick = (text: string) => {
    const file = new File([text], "tasks.json", { type: "application/json" });
    fireEvent.change(dialog.getByLabelText("File with tasks"), { target: { files: [file] } });
  };
  return { api, router, dialog, pick };
}

describe("importing tasks", () => {
  it("shows what comes first, and adds it after a yes", async () => {
    const { api, router, dialog, pick } = await openImport();
    pick(JSON.stringify({ tasks: [{ title: "Buy hay" }, { title: "Clean the cage" }] }));
    expect(await dialog.findByText("This adds 2 tasks and 0 subtasks.")).toBeDefined();
    expect(dialog.getByText("New sections: To do")).toBeDefined();
    expect(dialog.getByRole("list", { name: "Left out" }).textContent).toContain("Bad date");
    expect(api.tasks).toEqual([]);
    fireEvent.click(dialog.getByRole("button", { name: "Import 2 tasks" }));
    expect(await screen.findByText("Imported 2 tasks")).toBeDefined();
    expect(api.tasks.map(({ title }) => title)).toEqual(["Buy hay", "Clean the cage"]);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/projects/DEV/board");
    });
  });

  it("explains what is wrong with a file", async () => {
    const { dialog, pick } = await openImport();
    pick("hampter");
    expect(await dialog.findByText("This file isn't JSON.")).toBeDefined();
    pick("{}");
    expect(await dialog.findByText(/This file can't be used. tasks: Required/)).toBeDefined();
  });
});
