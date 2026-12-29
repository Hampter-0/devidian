import { codeAccount, desc, eq, githubApp, ne, repository, type Database } from "@devidian/db";

export interface GithubAppRow {
  id: number;
  slug: string;
  name: string;
  url: string;
  clientId: string;
  clientSecret: string;
  privateKey: string;
  webhookSecret: string | null;
}

export interface GithubAppRepository {
  find: () => Promise<GithubAppRow | undefined>;
  // Takes the place of the one there was. Accounts people connected belong to that one.
  save: (app: GithubAppRow, createdById: string) => Promise<void>;
  // Projects lose their repositories on GitHub too, as nothing can read them anymore.
  remove: () => Promise<void>;
}

export function createGithubAppRepository(db: Database): GithubAppRepository {
  return {
    find: async () => {
      const [row] = await db.select().from(githubApp).orderBy(desc(githubApp.createdAt)).limit(1);
      return row;
    },
    save: async (app, createdById) => {
      await db.transaction(async (tx) => {
        await tx.delete(codeAccount).where(eq(codeAccount.provider, "github"));
        await tx.insert(githubApp).values({ ...app, createdById });
        await tx.delete(githubApp).where(ne(githubApp.id, app.id));
      });
    },
    remove: async () => {
      await db.transaction(async (tx) => {
        await tx.delete(codeAccount).where(eq(codeAccount.provider, "github"));
        await tx.delete(repository).where(eq(repository.provider, "github"));
        await tx.delete(githubApp);
      });
    },
  };
}
