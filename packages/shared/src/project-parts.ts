import { z } from "zod";
import { fieldSchema } from "./fields.js";
import { labelSchema } from "./labels.js";
import { personSchema } from "./people.js";

export const projectPartsSchema = z.object({
  // Everyone who is in one of them.
  people: z.array(personSchema),
  // By project key.
  projects: z.record(
    z.string(),
    z.object({
      labels: z.array(labelSchema),
      peopleIds: z.array(z.string()),
      fields: z.array(fieldSchema),
    }),
  ),
});

export type ProjectParts = z.infer<typeof projectPartsSchema>;
