import { z } from "zod";
import { projectColorSchema } from "./projects.js";

export const LABEL_NAME_MAX = 40;

// Every new project starts with these; people rename, recolour, remove or add their own.
export const DEFAULT_LABELS = [
  { name: "feature", color: "#7c5cff" },
  { name: "fix", color: "#ef4444" },
  { name: "docs", color: "#3b82f6" },
  { name: "refactor", color: "#06b6d4" },
  { name: "test", color: "#22c55e" },
  { name: "chore", color: "#eab308" },
];

const name = z
  .string()
  .trim()
  .min(1, "Give the label a name")
  .max(LABEL_NAME_MAX, `Keep it under ${String(LABEL_NAME_MAX)} characters`);

export const labelSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
});

export const createLabelSchema = z.object({ name, color: projectColorSchema });

export const updateLabelSchema = z.object({ name, color: projectColorSchema }).partial();

export type Label = z.infer<typeof labelSchema>;
export type CreateLabelInput = z.infer<typeof createLabelSchema>;
export type UpdateLabelInput = z.infer<typeof updateLabelSchema>;
