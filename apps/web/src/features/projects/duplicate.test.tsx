import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const john = fakeMember("John Doe", "member");
const ALL = ["sections", "labels", "fields", "tasks", "dates", "assignees", "notes", "meetings"];

async function openDuplicating() {
  const project = fakeProject("Hampter cage", "CAGE", {
    color: "#22c55e",
    memberIds: [testUser.id, john.id],
  });
  const api = installFakeApi({ projects: [project], members: [john] });
  const router = renderApp("/projects/CAGE/settings");
  fireEvent.click(await screen.findByRole("button", { name: "Duplicate project" }, slow));
  const dialog = await screen.findByRole("dialog", { name: "Duplicate project" });
  const body = () => api.requests.find(({ url }) => url === "/api/projects/CAGE/duplicate")?.body;
  const send = () => {
    fireEvent.click(within(dialog).getByRole("button", { name: "Duplicate project" }));
  };
  return { api, router, dialog, body, send };
}

describe("duplicating a project", () => {
  it("copies everything for the same people and opens the copy", async () => {
    const { router, body, send } = await openDuplicating();
    send();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/projects/HCC/board");
    });
    expect(body()).toEqual({
      name: "Hampter cage copy",
      key: "HCC",
      color: "#22c55e",
      memberIds: [john.id],
      teamIds: [],
      parts: ALL,
    });
  });

  it("can move the dates", async () => {
    const { dialog, body, send } = await openDuplicating();
    fireEvent.change(within(dialog).getByLabelText("Dates in the copy"), {
      target: { value: "move" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /^Start date/ }));
    const panel = await screen.findByRole("dialog", { name: "Pick start date" });
    fireEvent.click(within(panel).getByRole("button", { name: /\b15\b/ }));
    send();
    await waitFor(() => {
      expect(body()).toMatchObject({ startDate: expect.stringMatching(/-15$/) as string });
    });
  });

  it("can go without the tasks and explains a taken key", async () => {
    const { dialog, body, send } = await openDuplicating();
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Tasks" }));
    expect(within(dialog).queryByLabelText("Dates in the copy")).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Key"), { target: { value: "cage" } });
    send();
    expect(await within(dialog).findByText("Another project already uses this key.")).toBeDefined();
    expect(body()).toMatchObject({
      key: "CAGE",
      parts: ["sections", "labels", "fields", "notes", "meetings"],
    });
  });
});
