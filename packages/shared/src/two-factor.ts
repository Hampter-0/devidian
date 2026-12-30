import { z } from "zod";

// Sent with a 403 as long as someone still has to set up two-step verification.
export const TWO_FACTOR_NEEDED = "TWO_FACTOR_NEEDED";

export const twoFactorStatusSchema = z.object({
  authenticator: z.boolean(),
  // Whether the server can send codes by email.
  emailCodes: z.boolean(),
  // Whether the workspace asks it of this account.
  required: z.boolean(),
});

export const updateTwoFactorPolicySchema = z.object({ required: z.boolean() });

export const twoFactorPolicySchema = z.object({
  required: z.boolean(),
  // Names of the people who sign in with only a password.
  missing: z.array(z.string()),
});

export type TwoFactorStatus = z.infer<typeof twoFactorStatusSchema>;
export type TwoFactorPolicy = z.infer<typeof twoFactorPolicySchema>;
export type UpdateTwoFactorPolicyInput = z.infer<typeof updateTwoFactorPolicySchema>;
