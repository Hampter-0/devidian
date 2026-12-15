import type { ChangeEmailInput, ChangePasswordInput, ResetPasswordInput } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function changePassword(input: ChangePasswordInput) {
  await apiFetch("/api/auth/change-password", "POST", {
    currentPassword: input.currentPassword,
    newPassword: input.password,
    revokeOtherSessions: input.signOutOthers,
  });
}

// For accounts that only sign in with GitHub so far.
export async function setPassword(input: ResetPasswordInput) {
  await apiFetch("/api/account/password", "POST", input);
}

export async function requestEmailChange(input: ChangeEmailInput) {
  await apiFetch("/api/account/email", "POST", input);
}
