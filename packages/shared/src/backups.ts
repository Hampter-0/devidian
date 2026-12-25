import { z } from "zod";

export const backupsSchema = z.object({
  // Off when it is turned off, or when the server misses the program for it.
  state: z.enum(["on", "off", "no-program"]),
  running: z.boolean(),
  last: z.object({ madeAt: z.iso.datetime(), bytes: z.number() }).nullable(),
  // When the last try went wrong, if that was after the last one that worked.
  failedAt: z.iso.datetime().nullable(),
  count: z.number().int(),
  kept: z.number().int(),
  // The time of day, on the clock of the server.
  time: z.string(),
});

export type Backups = z.infer<typeof backupsSchema>;
