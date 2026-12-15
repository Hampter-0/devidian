import type { SessionUser } from "@devidian/shared";
import { sessionsResponse, type FakeSessionsState } from "./fake-sessions.js";
import { twoFactorResponse, type FakeTwoFactorState } from "./fake-two-factor.js";

export const testPassword = "correct-horse-battery";

export interface FakeAccountState extends FakeTwoFactorState, FakeSessionsState {
  mustChangePassword: boolean;
  accounts: { id: string; providerId: string }[];
  profile: Pick<SessionUser, "name" | "image" | "timezone">;
}

const noContent = () => new Response(null, { status: 204 });

function changePassword(body: unknown) {
  const { currentPassword } = body as { currentPassword?: string };
  if (currentPassword !== testPassword) {
    return Response.json(
      { message: "Invalid password", code: "INVALID_PASSWORD" },
      { status: 400 },
    );
  }
  return Response.json({ token: null });
}

function requestEmailChange(body: unknown) {
  const { password } = body as { password?: string };
  if (password !== testPassword) {
    return Response.json({ message: "That's not your password" }, { status: 403 });
  }
  return new Response(null, { status: 202 });
}

export function accountResponse(state: FakeAccountState, route: string, body: unknown) {
  if (route === "PATCH /api/account/profile") {
    Object.assign(state.profile, body);
    return noContent();
  }
  if (route === "PUT /api/account/avatar") {
    state.profile.image = "/api/avatars/new-avatar.png";
    return noContent();
  }
  if (route === "DELETE /api/account/avatar") {
    state.profile.image = null;
    return noContent();
  }
  if (route === "POST /api/auth/change-password") {
    return changePassword(body);
  }
  if (route === "POST /api/account/email") {
    return requestEmailChange(body);
  }
  if (route === "POST /api/account/password") {
    state.accounts.push({ id: "credential-2", providerId: "credential" });
    return noContent();
  }
  if (route === "POST /api/account/first-password") {
    state.mustChangePassword = false;
    return noContent();
  }
  return twoFactorResponse(state, route, body) ?? sessionsResponse(state, route);
}
