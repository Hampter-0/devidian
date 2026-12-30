import type { TwoFactorPolicy } from "@devidian/shared";

export const testTotpCode = "123456";
export const testBackupCodes = ["abcde-12345", "fghij-67890"];

const correctPassword = "correct-horse-battery";
const setupUri = "otpauth://totp/Company:jane%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Company";

export interface FakeTwoFactorState {
  signedIn: boolean;
  twoFactorEnabled: boolean;
  authenticator: boolean;
  emailCodes: boolean;
  twoFactorPolicy: TwoFactorPolicy;
}

export function fakeTwoFactorState() {
  return {
    twoFactorEnabled: false,
    authenticator: false,
    emailCodes: true,
    twoFactorPolicy: { required: false, missing: [] },
  };
}

const invalid = (code: string, status: number) =>
  Response.json({ message: code, code }, { status });

function hasPassword(body: unknown) {
  return (body as { password?: string }).password === correctPassword;
}

export function twoFactorChallenge(state: FakeTwoFactorState) {
  const twoFactorMethods = ["otp"];
  if (state.authenticator) {
    twoFactorMethods.unshift("totp");
  }
  return Response.json({ twoFactorRedirect: true, twoFactorMethods });
}

// Signing in with a code, or confirming a new authenticator app while signed in.
function verify(state: FakeTwoFactorState, valid: boolean) {
  if (!valid) {
    return invalid("INVALID_CODE", 401);
  }
  if (state.signedIn) {
    state.authenticator = true;
    state.twoFactorEnabled = true;
  }
  state.signedIn = true;
  return Response.json({ token: "session" });
}

function enable(state: FakeTwoFactorState, body: unknown) {
  if (!hasPassword(body)) {
    return invalid("INVALID_PASSWORD", 400);
  }
  if ((body as { method?: string }).method === "otp") {
    state.twoFactorEnabled = true;
    return Response.json({ method: "otp" });
  }
  return Response.json({ method: "totp", totpURI: setupUri, backupCodes: testBackupCodes });
}

function disable(state: FakeTwoFactorState, body: unknown) {
  if (!hasPassword(body)) {
    return invalid("INVALID_PASSWORD", 400);
  }
  state.twoFactorEnabled = false;
  state.authenticator = false;
  return Response.json({ status: true });
}

function changePolicy(state: FakeTwoFactorState, body: unknown) {
  const { required } = body as { required: boolean };
  if (required && !state.twoFactorEnabled) {
    return invalid("Set up two-step verification for your own account first", 409);
  }
  state.twoFactorPolicy.required = required;
  return Response.json(state.twoFactorPolicy);
}

export function twoFactorResponse(state: FakeTwoFactorState, route: string, body: unknown) {
  const code = (body as { code?: string } | undefined)?.code;
  if (route === "GET /api/account/two-factor") {
    const { authenticator, emailCodes, twoFactorPolicy } = state;
    return Response.json({ authenticator, emailCodes, required: twoFactorPolicy.required });
  }
  if (route === "PUT /api/two-factor-policy") {
    return changePolicy(state, body);
  }
  if (route === "GET /api/two-factor-policy") {
    return Response.json(state.twoFactorPolicy);
  }
  if (
    route === "POST /api/auth/two-factor/verify-totp" ||
    route === "POST /api/auth/two-factor/verify-otp"
  ) {
    return verify(state, code === testTotpCode);
  }
  if (route === "POST /api/auth/two-factor/verify-backup-code") {
    return verify(state, testBackupCodes.includes(code ?? ""));
  }
  if (route === "POST /api/auth/two-factor/send-otp") {
    return Response.json({ status: true });
  }
  if (route === "POST /api/auth/two-factor/enable") {
    return enable(state, body);
  }
  if (route === "POST /api/auth/two-factor/disable") {
    return disable(state, body);
  }
  if (route === "POST /api/auth/two-factor/generate-backup-codes" && hasPassword(body)) {
    return Response.json({ status: true, backupCodes: testBackupCodes });
  }
  return undefined;
}
