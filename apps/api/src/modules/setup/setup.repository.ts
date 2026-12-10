import { account, sql, user, workspace, type Database } from "@devidian/db";

export interface NewInstallation {
  workspaceName: string;
  name: string;
  email: string;
  passwordHash: string;
}

export interface SetupRepository {
  isComplete: () => Promise<boolean>;
  // Returns false when another request completed setup first.
  complete: (installation: NewInstallation) => Promise<boolean>;
}

export function createSetupRepository(db: Database): SetupRepository {
  return {
    isComplete: async () => {
      const rows = await db.select({ id: workspace.id }).from(workspace).limit(1);
      return rows.length > 0;
    },
    complete: (installation) =>
      db.transaction(async (tx) => {
        // Serialises concurrent setup requests so only one workspace and owner are created.
        await tx.execute(sql`lock table ${workspace} in exclusive mode`);
        const existing = await tx.select({ id: workspace.id }).from(workspace).limit(1);
        if (existing.length > 0) {
          return false;
        }

        await tx.insert(workspace).values({ name: installation.workspaceName });
        const [owner] = await tx
          .insert(user)
          .values({
            name: installation.name,
            email: installation.email,
            emailVerified: true,
            role: "owner",
          })
          .returning({ id: user.id });
        if (!owner) {
          throw new Error("Failed to create the owner account");
        }
        await tx.insert(account).values({
          userId: owner.id,
          providerId: "credential",
          accountId: owner.id,
          password: installation.passwordHash,
        });
        return true;
      }),
  };
}
