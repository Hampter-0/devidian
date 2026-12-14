import { asc, eq, user, type Database } from "@devidian/db";
import type { Member, Role } from "@devidian/shared";

export interface MembersRepository {
  list: () => Promise<Member[]>;
  find: (id: string) => Promise<Member | undefined>;
  findByEmail: (email: string) => Promise<Member | undefined>;
  updateRole: (id: string, role: Role) => Promise<void>;
  setMustChangePassword: (id: string, value: boolean) => Promise<void>;
  mustChangePassword: (id: string) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
}

const columns = {
  id: user.id,
  name: user.name,
  email: user.email,
  image: user.image,
  role: user.role,
  createdAt: user.createdAt,
};

export function createMembersRepository(db: Database): MembersRepository {
  async function findWhere(condition: ReturnType<typeof eq>) {
    const [row] = await db.select(columns).from(user).where(condition).limit(1);
    return row;
  }

  return {
    list: () => db.select(columns).from(user).orderBy(asc(user.createdAt)),
    find: (id) => findWhere(eq(user.id, id)),
    findByEmail: (email) => findWhere(eq(user.email, email.toLowerCase())),
    updateRole: async (id, role) => {
      await db.update(user).set({ role }).where(eq(user.id, id));
    },
    setMustChangePassword: async (id, value) => {
      await db.update(user).set({ mustChangePassword: value }).where(eq(user.id, id));
    },
    mustChangePassword: async (id) => {
      const [row] = await db
        .select({ value: user.mustChangePassword })
        .from(user)
        .where(eq(user.id, id));
      return row?.value ?? false;
    },
    // Sessions and linked accounts go with the user through ON DELETE CASCADE.
    remove: async (id) => {
      await db.delete(user).where(eq(user.id, id));
    },
  };
}
