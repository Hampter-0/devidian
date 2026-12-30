import {
  account,
  and,
  asc,
  eq,
  exists,
  twoFactor,
  user,
  workspace,
  type Database,
} from "@devidian/db";

export interface TwoFactorRepository {
  isRequired: () => Promise<boolean>;
  setRequired: (required: boolean) => Promise<void>;
  // Whether the workspace asks it of them, set up or not.
  isRequiredOf: (userId: string) => Promise<boolean>;
  hasPassword: (userId: string) => Promise<boolean>;
  hasAuthenticator: (userId: string) => Promise<boolean>;
  namesWithout: () => Promise<string[]>;
}

export function createTwoFactorRepository(db: Database): TwoFactorRepository {
  // Codes only protect passwords: GitHub has its own two-step verification.
  const withPassword = db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, user.id), eq(account.providerId, "credential")));

  return {
    isRequired: async () => {
      const [row] = await db.select({ required: workspace.twoFactorRequired }).from(workspace);
      return row?.required ?? false;
    },
    setRequired: async (required) => {
      await db.update(workspace).set({ twoFactorRequired: required });
    },
    isRequiredOf: async (userId) => {
      const rows = await db
        .select({ id: user.id })
        .from(user)
        .innerJoin(workspace, eq(workspace.twoFactorRequired, true))
        .where(and(eq(user.id, userId), exists(withPassword)));
      return rows.length > 0;
    },
    hasPassword: async (userId) => {
      const rows = await db
        .select({ id: user.id })
        .from(user)
        .where(and(eq(user.id, userId), exists(withPassword)));
      return rows.length > 0;
    },
    // Unverified rows are authenticator setups that were never finished.
    hasAuthenticator: async (userId) => {
      const rows = await db
        .select({ id: twoFactor.id })
        .from(twoFactor)
        .where(and(eq(twoFactor.userId, userId), eq(twoFactor.verified, true)));
      return rows.length > 0;
    },
    namesWithout: async () => {
      const rows = await db
        .select({ name: user.name })
        .from(user)
        .where(and(eq(user.twoFactorEnabled, false), exists(withPassword)))
        .orderBy(asc(user.name));
      return rows.map(({ name }) => name);
    },
  };
}
