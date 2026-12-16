import { z } from "zod";

// The public face of a user: enough to show a name and avatar.
export const personSchema = z.object({
  id: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});

export type Person = z.infer<typeof personSchema>;
