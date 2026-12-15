import { z } from "zod";

export const activeSessionSchema = z.object({
  id: z.string(),
  // e.g. "Chrome on Windows"
  device: z.string(),
  mobile: z.boolean(),
  ipAddress: z.string().nullable(),
  lastActiveAt: z.iso.datetime(),
  current: z.boolean(),
});

export type ActiveSession = z.infer<typeof activeSessionSchema>;
