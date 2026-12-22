import { z } from "zod";

export const SECTION_NAME_MAX = 100;

const name = z
  .string()
  .trim()
  .min(1, "Give the section a name")
  .max(SECTION_NAME_MAX, `Keep it under ${String(SECTION_NAME_MAX)} characters`);

export const sectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.number(),
});

export const createSectionSchema = z.object({ name, position: z.number().optional() });

export const updateSectionSchema = z.object({ name, position: z.number() }).partial();

export type Section = z.infer<typeof sectionSchema>;
export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
