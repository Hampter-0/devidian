import { twoFactor } from "better-auth/plugins";
import type { AuthEmails } from "./auth.js";

export const TWO_FACTOR_CODE_MINUTES = 5;

export function twoFactorPlugin(emails: Pick<AuthEmails, "sendTwoFactorCode">) {
  return twoFactor({
    otpOptions: {
      period: TWO_FACTOR_CODE_MINUTES,
      storeOTP: "hashed",
      sendOTP: ({ user, otp }) => emails.sendTwoFactorCode(user, otp),
    },
  });
}
