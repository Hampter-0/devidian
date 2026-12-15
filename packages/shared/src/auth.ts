import { z } from "zod";
import { roleSchema } from "./members.js";
import { PASSWORD_MIN_LENGTH } from "./setup.js";

export const signInSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password"),
});

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
});

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${String(PASSWORD_MIN_LENGTH)} characters`)
  .max(128);

function passwordsMatch(input: { password: string; confirmPassword: string }) {
  return input.password === input.confirmPassword;
}

const mismatch = { error: "Passwords don't match", path: ["confirmPassword"] };

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine(passwordsMatch, mismatch);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: newPassword,
    confirmPassword: z.string(),
    signOutOthers: z.boolean().default(false),
  })
  .refine(passwordsMatch, mismatch);

export const sessionUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullish(),
  role: roleSchema,
  mustChangePassword: z.boolean().default(false),
  timezone: z.string().nullish(),
  twoFactorEnabled: z.boolean().default(false),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SessionUser = z.infer<typeof sessionUserSchema>;
