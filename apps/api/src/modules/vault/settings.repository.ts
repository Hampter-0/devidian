import { eq, vault, type Database } from "@devidian/db";
import type { VaultSettings } from "@devidian/shared";

export interface SettingsRepository {
  find: (vaultId: string) => Promise<VaultSettings | undefined>;
  save: (vaultId: string, settings: VaultSettings) => Promise<void>;
}

export function createSettingsRepository(db: Database): SettingsRepository {
  return {
    find: async (vaultId) => {
      const [row] = await db
        .select({
          templatesFolderId: vault.templatesFolderId,
          dailyFolderId: vault.dailyFolderId,
          dailyTemplateId: vault.dailyTemplateId,
        })
        .from(vault)
        .where(eq(vault.id, vaultId));
      return row;
    },
    save: async (vaultId, settings) => {
      await db.update(vault).set(settings).where(eq(vault.id, vaultId));
    },
  };
}
