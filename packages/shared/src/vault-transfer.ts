import { z } from "zod";

// Takes a note or folder to another vault.
export const transferSchema = z.object({
  vaultId: z.uuid(),
  // Null for the top of the vault.
  folderId: z.uuid().nullable().default(null),
  // Leaves the first one where it is.
  copy: z.boolean(),
});

// Where it is now.
export const transferredSchema = z.object({ vaultId: z.string(), id: z.string() });

export type TransferInput = z.infer<typeof transferSchema>;
export type Transferred = z.infer<typeof transferredSchema>;
