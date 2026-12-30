import { z } from "zod";

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;

// The app makes a square PNG of this size from whatever someone picks.
export const ICON_SIZE = 512;

export const workspaceSchema = z.object({
  name: z.string(),
  logoUrl: z.string().nullable(),
  // For the browser tab and the installed app.
  iconUrl: z.string().nullable(),
  accent: z.string().nullable(),
});

export const workspaceNameSchema = z.object({
  name: z.string().trim().min(1, "Enter a workspace name").max(80),
});

export const updateWorkspaceSchema = workspaceNameSchema.partial().extend({
  accent: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour")
    .toLowerCase()
    .nullable()
    .optional(),
});

export type Workspace = z.infer<typeof workspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
