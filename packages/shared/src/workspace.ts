import { z } from "zod";

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;

export const workspaceSchema = z.object({
  name: z.string(),
  logoUrl: z.string().nullable(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(1, "Enter a workspace name").max(80),
});

export type Workspace = z.infer<typeof workspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
