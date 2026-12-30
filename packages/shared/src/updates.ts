import { z } from "zod";

export const updateChannelSchema = z.enum(["release", "main", "source"]);

export const updatesSchema = z.object({
  // What this server follows: releases, every change on main, or code it was built from itself.
  channel: updateChannelSchema,
  installed: z.string(),
  latest: z.object({ name: z.string(), madeAt: z.iso.datetime(), url: z.url() }).nullable(),
  isNew: z.boolean(),
  // What is new since the installed version, the newest first.
  changes: z.array(z.string()),
  checkedAt: z.iso.datetime().nullable(),
  problem: z.string().nullable(),
});

export type UpdateChannel = z.infer<typeof updateChannelSchema>;
export type Updates = z.infer<typeof updatesSchema>;
