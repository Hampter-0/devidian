import { twoFactorPolicySchema, twoFactorStatusSchema } from "@devidian/shared";
import { apiFetch } from "./api.js";

export async function getTwoFactorStatus() {
  const response = await apiFetch("/api/account/two-factor");
  return twoFactorStatusSchema.parse(await response.json());
}

export async function getTwoFactorPolicy() {
  const response = await apiFetch("/api/two-factor-policy");
  return twoFactorPolicySchema.parse(await response.json());
}

export async function requireTwoFactor(required: boolean) {
  await apiFetch("/api/two-factor-policy", "PUT", { required });
}
