import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

afterEach(cleanup);

it("sets reminders for one task with the bell next to its date", async () => {
  const task = { ...fakeTask("DEV", 1, "Feed the hampter"), dueDate: "2030-01-20" };
  const api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    tasks: [task],
  });
  renderApp("/projects/DEV/list?task=1");
  fireEvent.click(await screen.findByRole("button", { name: "Reminders for DEV-1, 2 set" }, slow));
  expect(await screen.findByText(/Your usual moments, at 09:00/)).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Remove 1 day before" }));
  await waitFor(() => {
    expect(api.taskReminders[task.id]).toHaveLength(1);
  });
  expect(screen.getByText(/Only for this task/)).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Use my usual moments" }));
  await waitFor(() => {
    expect(api.taskReminders).toEqual({});
  });
});
