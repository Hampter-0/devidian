import { z } from "zod";

// What came out of a zip with notes.
export const vaultImportSchema = z.object({
  notes: z.number().int(),
  folders: z.number().int(),
  files: z.number().int(),
  skipped: z.array(z.object({ path: z.string(), reason: z.string() })),
});

export const importPlaceSchema = z.object({ folderId: z.uuid().nullable().default(null) });

export type VaultImport = z.infer<typeof vaultImportSchema>;
