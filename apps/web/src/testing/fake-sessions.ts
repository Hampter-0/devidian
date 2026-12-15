import type { ActiveSession } from "@devidian/shared";

export interface FakeSessionsState {
  sessions: ActiveSession[];
}

export const currentSession: ActiveSession = {
  id: "session-here",
  device: "Chrome on Windows",
  mobile: false,
  ipAddress: "192.0.2.10",
  lastActiveAt: new Date().toISOString(),
  current: true,
};

export function fakeSessionsState(): FakeSessionsState {
  return { sessions: [currentSession] };
}

export function sessionsResponse(state: FakeSessionsState, route: string) {
  if (route === "GET /api/account/sessions") {
    return Response.json(state.sessions);
  }
  if (route === "POST /api/account/sessions/sign-out-others") {
    state.sessions = state.sessions.filter((session) => session.current);
    return new Response(null, { status: 204 });
  }
  const signOut = /^DELETE \/api\/account\/sessions\/(.+)$/.exec(route);
  if (signOut) {
    state.sessions = state.sessions.filter((session) => session.id !== signOut[1]);
    return new Response(null, { status: 204 });
  }
  return undefined;
}
