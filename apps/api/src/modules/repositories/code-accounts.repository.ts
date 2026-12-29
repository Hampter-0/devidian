import { and, asc, codeAccount, eq, type Database } from "@devidian/db";
import type { RepoProvider } from "@devidian/shared";

export type CodeAccountRow = typeof codeAccount.$inferSelect;

interface Tokens {
  token: string;
  refreshToken: string | null;
  expiresAt: Date | null;
}

interface NewAccount extends Tokens {
  userId: string;
  provider: RepoProvider;
  host: string;
  externalId: string;
  name: string;
}

export interface CodeAccountsRepository {
  list: (userId: string) => Promise<CodeAccountRow[]>;
  find: (
    userId: string,
    provider: RepoProvider,
    host: string,
  ) => Promise<CodeAccountRow | undefined>;
  // Takes the place of the one they had there.
  save: (account: NewAccount) => Promise<void>;
  renew: (id: string, tokens: Tokens) => Promise<void>;
  remove: (userId: string, id: string) => Promise<boolean>;
}

export function createCodeAccountsRepository(db: Database): CodeAccountsRepository {
  return {
    list: (userId) =>
      db
        .select()
        .from(codeAccount)
        .where(eq(codeAccount.userId, userId))
        .orderBy(asc(codeAccount.createdAt)),
    find: async (userId, provider, host) => {
      const [row] = await db
        .select()
        .from(codeAccount)
        .where(
          and(
            eq(codeAccount.userId, userId),
            eq(codeAccount.provider, provider),
            eq(codeAccount.host, host),
          ),
        );
      return row;
    },
    save: async (account) => {
      await db
        .insert(codeAccount)
        .values(account)
        .onConflictDoUpdate({
          target: [codeAccount.userId, codeAccount.provider, codeAccount.host],
          set: account,
        });
    },
    renew: async (id, tokens) => {
      await db.update(codeAccount).set(tokens).where(eq(codeAccount.id, id));
    },
    remove: async (userId, id) => {
      const gone = await db
        .delete(codeAccount)
        .where(and(eq(codeAccount.id, id), eq(codeAccount.userId, userId)))
        .returning({ id: codeAccount.id });
      return gone.length > 0;
    },
  };
}
