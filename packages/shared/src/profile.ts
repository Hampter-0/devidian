import { z } from "zod";

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
// No SVG: a profile photo never needs it.
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

function isTimezone(name: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

export const timezoneSchema = z.string().refine(isTimezone, "Pick a time zone");

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
  timezone: timezoneSchema.nullable(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changeEmailSchema = z.object({
  newEmail: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password"),
});

export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
