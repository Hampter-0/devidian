import {
  calendarFeedSchema,
  planningSchema,
  type ChangeOccurrenceInput,
  type SaveMeetingInput,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

const path = (projectKey: string) => `/api/projects/${encodeURIComponent(projectKey)}/meetings`;

export async function getPlanning(projectKey: string, from: string, to: string) {
  const query = new URLSearchParams({ from, to }).toString();
  return planningSchema.parse(await (await apiFetch(`${path(projectKey)}?${query}`)).json());
}

export async function saveMeeting(
  projectKey: string,
  id: string | undefined,
  input: SaveMeetingInput,
) {
  if (id) {
    await apiFetch(`${path(projectKey)}/${id}`, "PUT", input);
    return;
  }
  await apiFetch(path(projectKey), "POST", input);
}

export async function cancelMeeting(projectKey: string, id: string) {
  await apiFetch(`${path(projectKey)}/${id}`, "DELETE");
}

export async function changeOccurrence(
  projectKey: string,
  id: string,
  day: string,
  change: ChangeOccurrenceInput,
) {
  await apiFetch(`${path(projectKey)}/${id}/days/${day}`, "PUT", change);
}

// Puts one that moved back on its own day and time.
export async function restoreOccurrence(projectKey: string, id: string, day: string) {
  await apiFetch(`${path(projectKey)}/${id}/days/${day}`, "DELETE");
}

const FEED = "/api/calendar-feed";

export async function getCalendarFeed() {
  return calendarFeedSchema.parse(await (await apiFetch(FEED)).json());
}

export async function renewCalendarFeed() {
  return calendarFeedSchema.parse(await (await apiFetch(FEED, "POST")).json());
}

export async function setFeedTasks(tasks: boolean) {
  return calendarFeedSchema.parse(await (await apiFetch(FEED, "PATCH", { tasks })).json());
}

export async function removeCalendarFeed() {
  await apiFetch(FEED, "DELETE");
}
