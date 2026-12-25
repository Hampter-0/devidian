import { pokerSchema, type DealInput } from "@devidian/shared";
import { apiFetch } from "../../../../lib/api.js";

const path = (projectKey: string, part: string) =>
  `/api/projects/${encodeURIComponent(projectKey)}/poker/${part}`;

const read = async (response: Response) => pokerSchema.parse(await response.json());

export async function takeSeat(projectKey: string) {
  return read(await apiFetch(path(projectKey, "seat"), "POST"));
}

export async function playCard(projectKey: string, card: string | null) {
  return read(await apiFetch(path(projectKey, "card"), "PUT", { card }));
}

export async function revealCards(projectKey: string) {
  return read(await apiFetch(path(projectKey, "reveal"), "POST"));
}

export async function dealTask(projectKey: string, input: DealInput) {
  return read(await apiFetch(path(projectKey, "task"), "PUT", input));
}
