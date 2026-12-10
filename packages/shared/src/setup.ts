import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 10;

export const setupCodeSchema = z.object({
  code: z.string().trim().min(1, "Enter the setup code"),
});

export const setupSchema = setupCodeSchema.extend({
  workspaceName: z.string().trim().min(1, "Enter a workspace name").max(80),
  name: z.string().trim().min(1, "Enter your name").max(80),
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Use at least ${String(PASSWORD_MIN_LENGTH)} characters`)
    .max(128),
});

export const setupStatusSchema = z.object({
  required: z.boolean(),
});

export type SetupCodeInput = z.infer<typeof setupCodeSchema>;
export type SetupInput = z.infer<typeof setupSchema>;
export type SetupStatus = z.infer<typeof setupStatusSchema>;
