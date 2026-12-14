import type { Team } from "@devidian/shared";

export interface FakeTeamsState {
  teams: Team[];
}

function teamId(url: string) {
  return url.split("/")[3];
}

function createTeam(state: FakeTeamsState, body: unknown) {
  const { name } = body as { name: string };
  const team: Team = { id: crypto.randomUUID(), name, memberIds: [] };
  state.teams.push(team);
  return Response.json(team, { status: 201 });
}

function updateTeam(state: FakeTeamsState, id: string | undefined, changes: Partial<Team>) {
  const team = state.teams.find((t) => t.id === id);
  if (!team) {
    return Response.json({ message: "Team not found" }, { status: 404 });
  }
  Object.assign(team, changes);
  return Response.json(team);
}

export function teamsResponse(state: FakeTeamsState, url: string, method: string, body: unknown) {
  if (!url.startsWith("/api/teams")) {
    return undefined;
  }
  if (url === "/api/teams" && method === "POST") {
    return createTeam(state, body);
  }
  if (url === "/api/teams") {
    return Response.json(state.teams);
  }
  if (url.endsWith("/members")) {
    return updateTeam(state, teamId(url), { memberIds: (body as { userIds: string[] }).userIds });
  }
  if (method === "PATCH") {
    return updateTeam(state, teamId(url), { name: (body as { name: string }).name });
  }
  state.teams = state.teams.filter((t) => t.id !== teamId(url));
  return new Response(null, { status: 204 });
}
