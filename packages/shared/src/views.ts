import { z } from "zod";
import { personSchema } from "./people.js";

export const VIEW_LAYOUTS = ["list", "board", "calendar"] as const;
export const viewLayoutSchema = z.enum(VIEW_LAYOUTS);
const SETTINGS_MAX = 20_000;

// The filters, sorting and grouping; what they mean is up to the web app.
const settingsSchema = z
  .record(z.string(), z.json())
  .refine((settings) => JSON.stringify(settings).length <= SETTINGS_MAX, "That is too much");

const fields = {
  name: z.string().trim().min(1, "Give the view a name").max(80, "Keep it under 80 characters"),
  layout: viewLayoutSchema,
  settings: settingsSchema,
  // Whether everyone in the workspace has it; each sees only the tasks they can open.
  shared: z.boolean(),
};

export const createViewSchema = z.object(fields);
export const updateViewSchema = z.object(fields).partial();

export const savedViewSchema = z.object({
  id: z.string(),
  ...fields,
  createdBy: personSchema.nullable(),
  canManage: z.boolean(),
});

export type ViewLayout = z.infer<typeof viewLayoutSchema>;
export type SavedView = z.infer<typeof savedViewSchema>;
export type CreateViewInput = z.infer<typeof createViewSchema>;
export type UpdateViewInput = z.infer<typeof updateViewSchema>;
