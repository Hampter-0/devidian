import { teamSchema, type TeamNameInput } from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

export async function listTeams() {
  const response = await apiFetch("/api/teams");
  return z.array(teamSchema).parse(await response.json());
}

export async function createTeam(input: TeamNameInput) {
  const response = await apiFetch("/api/teams", "POST", input);
  return teamSchema.parse(await response.json());
}

export async function renameTeam(id: string, input: TeamNameInput) {
  const response = await apiFetch(`/api/teams/${id}`, "PATCH", input);
  return teamSchema.parse(await response.json());
}

export async function setTeamMembers(id: string, userIds: string[]) {
  const response = await apiFetch(`/api/teams/${id}/members`, "PUT", { userIds });
  return teamSchema.parse(await response.json());
}

export async function deleteTeam(id: string) {
  await apiFetch(`/api/teams/${id}`, "DELETE");
}
