import { and, asc, eq, or, savedView, sql, user, type Database, type SQL } from "@devidian/db";
import {
  viewLayoutSchema,
  type CreateViewInput,
  type SavedView,
  type UpdateViewInput,
} from "@devidian/shared";

export type ViewRow = Omit<SavedView, "canManage">;

export interface ViewsRepository {
  // Their own and the shared ones, by name.
  listFor: (userId: string) => Promise<ViewRow[]>;
  findFor: (userId: string, id: string) => Promise<ViewRow | undefined>;
  create: (input: CreateViewInput, userId: string) => Promise<string>;
  update: (id: string, input: UpdateViewInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function createViewsRepository(db: Database): ViewsRepository {
  async function select(userId: string, only?: SQL) {
    const mayOpen = or(savedView.shared, eq(savedView.createdById, userId));
    const rows = await db
      .select({ view: savedView, maker: { id: user.id, name: user.name, image: user.image } })
      .from(savedView)
      .leftJoin(user, eq(user.id, savedView.createdById))
      .where(and(mayOpen, only))
      .orderBy(asc(sql`lower(${savedView.name})`), asc(savedView.createdAt));
    return rows.map(({ view, maker }) => ({
      id: view.id,
      name: view.name,
      layout: viewLayoutSchema.parse(view.layout),
      settings: view.settings as SavedView["settings"],
      shared: view.shared,
      createdBy: maker,
    }));
  }

  return {
    listFor: (userId) => select(userId),
    findFor: async (userId, id) => (await select(userId, eq(savedView.id, id)))[0],
    create: async (input, userId) => {
      const [made] = await db
        .insert(savedView)
        .values({ ...input, createdById: userId })
        .returning({ id: savedView.id });
      if (!made) {
        throw new Error("Could not save the view");
      }
      return made.id;
    },
    update: async (id, input) => {
      await db
        .update(savedView)
        .set({ ...input, updatedAt: new Date() })
        .where(eq(savedView.id, id));
    },
    remove: async (id) => {
      await db.delete(savedView).where(eq(savedView.id, id));
    },
  };
}
