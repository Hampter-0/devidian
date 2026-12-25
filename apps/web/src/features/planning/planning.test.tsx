import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addDays, todayIsoDate } from "../../lib/iso-date.js";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeNotification } from "../../testing/fake-inbox.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeMeeting } from "../../testing/fake-planning.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { agendaOf, lengthLabel } from "./meeting-times.js";
import { choiceOf, movedAlong, toCustom, withUnit } from "./repeat-choices.js";

const tomorrow = addDays(todayIsoDate(), 1);
const jane = { id: testUser.id, name: testUser.name, image: null };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function standup() {
  return fakeMeeting("Standup", {
    startDate: tomorrow,
    startTime: "09:15",
    minutes: 15,
    repeat: { kind: "daily" },
    location: "https://meet.example.com/standup",
    people: [jane],
  });
}

async function open(meetings = [standup()]) {
  const api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    members: [{ ...fakeMember(testUser.name, "owner"), id: testUser.id }],
    meetings,
    profile: { name: testUser.name, image: null, timezone: "UTC" },
  });
  renderApp("/projects/DEV/planning");
  await screen.findByRole("button", { name: "New meeting" }, slow);
  return api;
}

async function choose(title: string, action: string) {
  const [button] = screen.getAllByRole("button", { name: new RegExp(`^Actions for ${title}`) });
  if (!button) {
    throw new Error("No such meeting");
  }
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  fireEvent.click(await screen.findByRole("menuitem", { name: action }));
}

const dialog = async (name: string) => within(await screen.findByRole("dialog", { name }));
const days = () => screen.getAllByRole("region").length;

describe("the planning of a project", () => {
  it("plans a meeting for some of its people", async () => {
    const api = await open([]);
    expect(screen.getByText("Nothing planned")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "New meeting" }));
    const form = await dialog("New meeting");
    const save = form.getByRole<HTMLButtonElement>("button", { name: "Plan meeting" });
    expect(save.disabled).toBe(true);
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Review" } });
    fireEvent.change(form.getByLabelText("Time"), { target: { value: "14:30" } });
    fireEvent.change(form.getByLabelText("Length"), { target: { value: "60" } });
    fireEvent.change(form.getByLabelText("Repeats"), { target: { value: "1" } });
    fireEvent.click(form.getByRole("button", { name: "People and teams" }));
    expect(save.disabled).toBe(true);
    fireEvent.click(form.getByRole("checkbox", { name: /Jane Doe/ }));
    fireEvent.click(save);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(api.meetings[0]).toMatchObject({
      title: "Review",
      startTime: "14:30",
      minutes: 60,
      timezone: "UTC",
      repeat: { kind: "weekly", days: [0, 1, 2, 3, 4] },
      everyone: false,
      personIds: [testUser.id],
    });
    expect(screen.getAllByText("14:30 – 15:30").length).toBeGreaterThan(1);
    expect(screen.getAllByText("Every weekday").length).toBeGreaterThan(1);
  });

  it("moves, skips and puts back one of them", async () => {
    await open();
    const before = days();
    const link = screen.getAllByRole("link", { name: "meet.example.com/standup" })[0];
    expect(link?.getAttribute("rel")).toContain("noopener");

    await choose("Standup", "Move this one");
    const form = await dialog("Move Standup");
    fireEvent.change(form.getByLabelText("Time"), { target: { value: "16:00" } });
    fireEvent.click(form.getByRole("button", { name: "Move" }));
    expect(await screen.findByText("16:00 – 16:15")).toBeDefined();
    expect(screen.getAllByText("Moved")).toHaveLength(1);

    await choose("Standup", "Back to the usual time");
    await waitFor(() => {
      expect(screen.queryByText("Moved")).toBeNull();
    });
    await choose("Standup", "Skip this one");
    await waitFor(() => {
      expect(days()).toBe(before - 1);
    });
  });

  it("changes and calls off a meeting", async () => {
    const api = await open();
    fireEvent.click(screen.getAllByRole("button", { name: "Standup" })[0] ?? document.body);
    const form = await dialog("Edit meeting");
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Daily" } });
    fireEvent.change(form.getByLabelText("Repeats"), { target: { value: "never" } });
    fireEvent.click(form.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("button", { name: "Daily" })).toBeDefined();
    expect(api.meetings).toHaveLength(1);

    await choose("Daily", "Call off meeting");
    fireEvent.click((await dialog("Call off Daily?")).getByRole("button", { name: "Call off" }));
    expect(await screen.findByText("Nothing planned")).toBeDefined();
  });

  it("shows more weeks", async () => {
    await open();
    const before = days();
    fireEvent.click(screen.getByRole("button", { name: "Show more weeks" }));
    await waitFor(() => {
      expect(days()).toBe(before + 28);
    });
  });
});

it("tells about meetings in the inbox and opens the planning", async () => {
  const meeting = { id: "1", title: "Standup", projectKey: "DEV", projectName: "Devidian" };
  installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    notifications: [
      fakeNotification("meeting", null, {
        text: "invited",
        meeting: { ...meeting, cancelled: false },
      }),
    ],
  });
  const router = renderApp("/inbox");
  const row = await screen.findByRole("button", { name: "Open Standup in Devidian" }, slow);
  expect(screen.getByText(/invited you to this meeting/)).toBeDefined();
  fireEvent.click(row);
  await waitFor(() => {
    expect(router.state.location.pathname).toBe("/projects/DEV/planning");
  });
});

it("gives a link for your own calendar", async () => {
  const api = installFakeApi();
  renderApp("/settings/notifications");
  const block = within(await screen.findByRole("region", { name: "Your calendar" }, slow));
  fireEvent.click(block.getByRole("button", { name: "Make a link" }));
  const first = (await block.findByLabelText<HTMLInputElement>("Calendar link")).value;
  fireEvent.click(block.getByRole("switch"));
  await waitFor(() => {
    expect(api.calendarFeed.tasks).toBe(true);
  });
  fireEvent.click(block.getByRole("button", { name: "Make a new link" }));
  await waitFor(() => {
    expect(block.getByLabelText<HTMLInputElement>("Calendar link").value).not.toBe(first);
  });
  fireEvent.click(block.getByRole("button", { name: "Turn off" }));
  expect(await block.findByRole("button", { name: "Make a link" })).toBeDefined();
});

describe("the rules and times of a meeting", () => {
  const monday = "2027-01-04";

  it("go along with another first day, unless they are your own", () => {
    const weekly = { kind: "weekly" as const, days: [0] };
    expect(choiceOf(weekly, monday)).toBe("2");
    expect(movedAlong(weekly, monday, "2027-01-06")).toEqual({ kind: "weekly", days: [2] });
    const custom = toCustom({ kind: "weekly", days: [0, 3] }, monday);
    expect(custom).toEqual({ kind: "custom", unit: "week", every: 1, days: [0, 3] });
    expect(movedAlong(custom, monday, "2027-01-06")).toEqual(custom);
    expect(withUnit(3, "month", monday)).toMatchObject({ unit: "month", every: 3, day: 4 });
  });

  it("fall on the day of who looks", () => {
    const occurrence = {
      meetingId: "1",
      day: monday,
      startsAt: "2027-01-04T23:30:00.000Z",
      endsAt: "2027-01-05T00:00:00.000Z",
      moved: false,
    };
    expect(agendaOf([occurrence], "UTC")[0]?.day).toBe(monday);
    expect(agendaOf([occurrence], "Europe/Amsterdam")[0]?.day).toBe("2027-01-05");
    expect([lengthLabel(45), lengthLabel(60), lengthLabel(90)]).toEqual([
      "45 min",
      "1 h",
      "1 h 30 min",
    ]);
  });
});
