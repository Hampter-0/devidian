import type { Registration } from "@devidian/shared";

export interface FakePasskeysState {
  passkeys: { id: string; name: string; createdAt: string }[];
  // The browser asks for another sign-in first when it isn't.
  freshSession: boolean;
  registration: Registration;
}

export function fakePasskeysState(): FakePasskeysState {
  return { passkeys: [], freshSession: true, registration: { open: false, domains: [] } };
}

export function fakePasskey(name: string) {
  return { id: `passkey-${name}`, name, createdAt: "2026-12-01T10:00:00.000Z" };
}

function registrationResponse(state: FakePasskeysState, method: string, body: unknown) {
  if (method === "PUT") {
    state.registration = body as Registration;
  }
  if (method === "POST") {
    return Response.json({ ok: true }, { status: 202 });
  }
  return Response.json(state.registration);
}

function changePasskeys(state: FakePasskeysState, action: string, body: unknown) {
  const { id = "", name = "" } = body as { id?: string; name?: string };
  if (action === "verify-registration") {
    state.passkeys.push(fakePasskey(name));
  }
  if (action === "delete-passkey") {
    state.passkeys = state.passkeys.filter((one) => one.id !== id);
  }
  const found = state.passkeys.find((one) => one.id === id);
  if (action === "update-passkey" && found) {
    found.name = name;
  }
  return Response.json({});
}

export function passkeysResponse(
  state: FakePasskeysState & { signedIn: boolean },
  url: string,
  method: string,
  body: unknown,
) {
  if (url === "/api/registration") {
    return registrationResponse(state, method, body);
  }
  if (!url.startsWith("/api/auth/passkey/")) {
    return undefined;
  }
  const action = url.slice("/api/auth/passkey/".length);
  if (action === "list-user-passkeys") {
    return Response.json(state.passkeys);
  }
  if (action === "generate-register-options" && !state.freshSession) {
    const refusal = { message: "Session is not fresh", code: "SESSION_NOT_FRESH" };
    return Response.json(refusal, { status: 403 });
  }
  if (action === "verify-authentication") {
    state.signedIn = true;
  }
  if (method === "POST") {
    return changePasskeys(state, action, body);
  }
  return Response.json({ challenge: "hampter" });
}
