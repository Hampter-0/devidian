import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "./session.api.js";

export const twoFactorMethodSchema = z.enum(["totp", "otp", "backup"]);
export type TwoFactorMethod = z.infer<typeof twoFactorMethodSchema>;

const verifyPaths: Record<TwoFactorMethod, string> = {
  totp: "/api/auth/two-factor/verify-totp",
  otp: "/api/auth/two-factor/verify-otp",
  backup: "/api/auth/two-factor/verify-backup-code",
};

export async function sendEmailCode() {
  await apiFetch("/api/auth/two-factor/send-otp", "POST", {});
}

export async function verifyTwoFactor(method: TwoFactorMethod, code: string, trustDevice: boolean) {
  await apiFetch(verifyPaths[method], "POST", { code, trustDevice });
  clearSessionCache();
}
