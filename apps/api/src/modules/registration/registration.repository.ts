import { workspace, type Database } from "@devidian/db";
import type { Registration } from "@devidian/shared";

export interface RegistrationRepository {
  find: () => Promise<Registration | undefined>;
  update: (registration: Registration) => Promise<void>;
}

export function createRegistrationRepository(db: Database): RegistrationRepository {
  return {
    find: async () => {
      const [row] = await db
        .select({ open: workspace.registrationOpen, domains: workspace.registrationDomains })
        .from(workspace)
        .limit(1);
      return row;
    },
    // There is one workspace per installation.
    update: async ({ open, domains }) => {
      await db.update(workspace).set({ registrationOpen: open, registrationDomains: domains });
    },
  };
}
