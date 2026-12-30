import {
  sessionUserSchema,
  type ResetPasswordInput,
  type SessionUser,
  type SignInInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { getTwoFactorStatus } from "../../lib/two-factor.api.js";

const sessionResponseSchema = z.object({ user: sessionUserSchema }).nullable();
const signInResponseSchema = z.object({
  twoFactorMethods: z.array(z.enum(["totp", "otp"])).optional(),
});

// Only a signed-in user is cached; "signed out" is always rechecked so a fresh sign-in is seen.
let cachedUser: SessionUser | undefined;
let twoFactorChecked = false;

export function clearSessionCache() {
  cachedUser = undefined;
  twoFactorChecked = false;
}

export async function getSessionUser() {
  if (cachedUser) {
    return cachedUser;
  }
  const response = await apiFetch("/api/auth/get-session");
  const session = sessionResponseSchema.parse(await response.json());
  cachedUser = session?.user;
  return cachedUser;
}

// Whether they have to set up two-step verification before they can do anything else.
export async function needsTwoFactor(user: SessionUser) {
  if (user.twoFactorEnabled || twoFactorChecked) {
    return false;
  }
  const { required } = await getTwoFactorStatus();
  twoFactorChecked = !required;
  return required;
}

// Returns the ways to finish signing in when two-step verification is on.
export async function signIn(input: SignInInput) {
  clearSessionCache();
  const response = await apiFetch("/api/auth/sign-in/email", "POST", input);
  return signInResponseSchema.parse(await response.json()).twoFactorMethods;
}

export async function signOut() {
  clearSessionCache();
  await apiFetch("/api/auth/sign-out", "POST", {});
}

export async function requestPasswordReset(email: string) {
  await apiFetch("/api/auth/request-password-reset", "POST", { email });
}

export async function resetPassword(token: string, newPassword: string) {
  await apiFetch("/api/auth/reset-password", "POST", { token, newPassword });
}

// Replaces the temporary password an admin gave out.
export async function chooseFirstPassword(input: ResetPasswordInput) {
  await apiFetch("/api/account/first-password", "POST", input);
  clearSessionCache();
}
