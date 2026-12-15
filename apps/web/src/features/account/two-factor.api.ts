import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "../auth/session.api.js";

const statusSchema = z.object({ authenticator: z.boolean() });
const setupSchema = z.object({ totpURI: z.string(), backupCodes: z.array(z.string()) });
const backupCodesSchema = z.object({ backupCodes: z.array(z.string()) });

export type AuthenticatorSetup = z.infer<typeof setupSchema>;

export async function getTwoFactorStatus() {
  const response = await apiFetch("/api/account/two-factor");
  return statusSchema.parse(await response.json());
}

// `issuer` is the name the authenticator app shows next to the code.
export async function startAuthenticatorSetup(password: string, issuer: string) {
  const response = await apiFetch("/api/auth/two-factor/enable", "POST", {
    password,
    issuer,
    method: "totp",
  });
  return setupSchema.parse(await response.json());
}

export async function confirmAuthenticator(code: string) {
  await apiFetch("/api/auth/two-factor/verify-totp", "POST", { code });
  clearSessionCache();
}

export async function enableEmailCodes(password: string) {
  await apiFetch("/api/auth/two-factor/enable", "POST", { password, method: "otp" });
  clearSessionCache();
}

export async function turnOffTwoFactor(password: string) {
  await apiFetch("/api/auth/two-factor/disable", "POST", { password });
  clearSessionCache();
}

export async function newBackupCodes(password: string) {
  const response = await apiFetch("/api/auth/two-factor/generate-backup-codes", "POST", {
    password,
  });
  return backupCodesSchema.parse(await response.json()).backupCodes;
}
