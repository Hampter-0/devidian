import { z } from "zod";
import { templatePartSchema, useTemplateSchema } from "./project-templates.js";

// Presets for the colour picker; any other hex colour is allowed too.
export const PROJECT_COLORS = [
  "#7c5cff",
  "#3b82f6",
  "#06b6d4",
  "#22c55e",
  "#eab308",
  "#f97316",
  "#ef4444",
  "#ec4899",
];

export const projectColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour")
  .transform((color) => color.toLowerCase());

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,5}$/, "Use 2 to 6 letters or digits, starting with a letter");

const accessFields = {
  memberIds: z.array(z.uuid()).max(1000).default([]),
  teamIds: z.array(z.uuid()).max(100).default([]),
};

export const projectSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  color: projectColorSchema,
  memberIds: z.array(z.string()),
  teamIds: z.array(z.string()),
  isPrivate: z.boolean(),
  pinned: z.boolean(),
  archived: z.boolean(),
  // Whether cards on the board show the newest image of their task.
  cardImages: z.boolean(),
  createdById: z.string().nullable(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Enter a project name").max(80),
  key: projectKeySchema,
  color: projectColorSchema,
  template: useTemplateSchema.optional(),
  ...accessFields,
});

export const duplicateProjectSchema = createProjectSchema.omit({ template: true }).extend({
  parts: z.array(templatePartSchema),
  // Moves all dates along with the first one; without it they stay the same.
  startDate: z.iso.date().optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1, "Enter a project name").max(80).optional(),
  color: projectColorSchema.optional(),
  archived: z.boolean().optional(),
  cardImages: z.boolean().optional(),
});

export const projectAccessSchema = z.object(accessFields);

// "Mobile app" becomes "MA", "Devidian" becomes "DEV".
export function suggestProjectKey(name: string) {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((word) => /^[A-Z]/.test(word));
  if (words.length === 0) {
    return "";
  }
  if (words.length === 1) {
    return (words[0] ?? "").slice(0, 3);
  }
  return words
    .map((word) => word[0])
    .join("")
    .slice(0, 6);
}

export type Project = z.infer<typeof projectSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type DuplicateProjectInput = z.infer<typeof duplicateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectAccessInput = z.infer<typeof projectAccessSchema>;
