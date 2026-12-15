import { and, eq, twoFactor, user, type Database } from "@devidian/db";
import type { UpdateProfileInput } from "@devidian/shared";

export interface AccountRepository {
  updateProfile: (userId: string, profile: UpdateProfileInput) => Promise<void>;
  image: (userId: string) => Promise<string | null>;
  setImage: (userId: string, image: string | null) => Promise<void>;
  hasAuthenticator: (userId: string) => Promise<boolean>;
}

export function createAccountRepository(db: Database): AccountRepository {
  return {
    updateProfile: async (userId, profile) => {
      await db
        .update(user)
        .set({ ...profile, updatedAt: new Date() })
        .where(eq(user.id, userId));
    },
    image: async (userId) => {
      const [row] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
      return row?.image ?? null;
    },
    setImage: async (userId, image) => {
      await db.update(user).set({ image, updatedAt: new Date() }).where(eq(user.id, userId));
    },
    // Unverified rows are authenticator setups that were never finished.
    hasAuthenticator: async (userId) => {
      const rows = await db
        .select({ id: twoFactor.id })
        .from(twoFactor)
        .where(and(eq(twoFactor.userId, userId), eq(twoFactor.verified, true)));
      return rows.length > 0;
    },
  };
}
