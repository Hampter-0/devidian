import { and, apiToken, asc, eq, isNull, lt, or, user, type Database } from "@devidian/db";
import type { ApiToken, ApiTokenAccess, SessionUser } from "@devidian/shared";

export interface NewApiToken {
  name: string;
  access: ApiTokenAccess;
  hash: string;
  ending: string;
  expiresAt: Date | null;
}

export interface TokenOwner {
  tokenId: string;
  access: ApiTokenAccess;
  expiresAt: Date | null;
  user: SessionUser;
}

export interface ApiTokensRepository {
  list: (userId: string) => Promise<ApiToken[]>;
  create: (userId: string, input: NewApiToken) => Promise<ApiToken>;
  remove: (userId: string, id: string) => Promise<boolean>;
  findOwner: (hash: string) => Promise<TokenOwner | undefined>;
  // Notes that it was used, unless that was already done since then.
  used: (id: string, now: Date, since: Date) => Promise<void>;
}

const shown = {
  id: apiToken.id,
  name: apiToken.name,
  access: apiToken.access,
  ending: apiToken.ending,
  createdAt: apiToken.createdAt,
  expiresAt: apiToken.expiresAt,
  lastUsedAt: apiToken.lastUsedAt,
};

type Row = Omit<ApiToken, "createdAt" | "expiresAt" | "lastUsedAt"> & {
  createdAt: Date;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
};

function toApiToken({ createdAt, expiresAt, lastUsedAt, ...rest }: Row): ApiToken {
  return {
    ...rest,
    createdAt: createdAt.toISOString(),
    expiresAt: expiresAt?.toISOString() ?? null,
    lastUsedAt: lastUsedAt?.toISOString() ?? null,
  };
}

export function createApiTokensRepository(db: Database): ApiTokensRepository {
  return {
    list: async (userId) => {
      const rows = await db
        .select(shown)
        .from(apiToken)
        .where(eq(apiToken.userId, userId))
        .orderBy(asc(apiToken.createdAt));
      return rows.map(toApiToken);
    },
    create: async (userId, input) => {
      const [row] = await db
        .insert(apiToken)
        .values({ ...input, userId })
        .returning(shown);
      if (!row) {
        throw new Error("Could not create the token");
      }
      return toApiToken(row);
    },
    remove: async (userId, id) => {
      const removed = await db
        .delete(apiToken)
        .where(and(eq(apiToken.id, id), eq(apiToken.userId, userId)))
        .returning({ id: apiToken.id });
      return removed.length > 0;
    },
    findOwner: async (hash) => {
      const [row] = await db
        .select({
          tokenId: apiToken.id,
          access: apiToken.access,
          expiresAt: apiToken.expiresAt,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
            mustChangePassword: user.mustChangePassword,
            timezone: user.timezone,
            twoFactorEnabled: user.twoFactorEnabled,
          },
        })
        .from(apiToken)
        .innerJoin(user, eq(user.id, apiToken.userId))
        .where(eq(apiToken.hash, hash));
      return row;
    },
    used: async (id, now, since) => {
      await db
        .update(apiToken)
        .set({ lastUsedAt: now })
        .where(
          and(eq(apiToken.id, id), or(isNull(apiToken.lastUsedAt), lt(apiToken.lastUsedAt, since))),
        );
    },
  };
}
