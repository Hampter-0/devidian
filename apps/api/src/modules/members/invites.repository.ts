import { and, desc, eq, gt, invitation, isNull, user, type Database } from "@devidian/db";
import type { Role } from "@devidian/shared";

export interface InviteRow {
  id: string;
  email: string | null;
  role: Role;
  invitedBy: string | null;
  expiresAt: Date;
}

export interface NewInvite {
  email: string | null;
  role: Role;
  tokenHash: string;
  invitedById: string;
  expiresAt: Date;
}

export interface InvitesRepository {
  listPending: () => Promise<InviteRow[]>;
  create: (invite: NewInvite) => Promise<InviteRow>;
  removePendingFor: (email: string) => Promise<void>;
  remove: (id: string) => Promise<boolean>;
  findPending: (tokenHash: string) => Promise<InviteRow | undefined>;
  claim: (id: string) => Promise<boolean>;
  release: (id: string) => Promise<void>;
}

const columns = {
  id: invitation.id,
  email: invitation.email,
  role: invitation.role,
  invitedBy: user.name,
  expiresAt: invitation.expiresAt,
};

function pending() {
  return and(isNull(invitation.acceptedAt), gt(invitation.expiresAt, new Date()));
}

export function createInvitesRepository(db: Database): InvitesRepository {
  function select() {
    return db.select(columns).from(invitation).leftJoin(user, eq(invitation.invitedById, user.id));
  }

  return {
    listPending: () => select().where(pending()).orderBy(desc(invitation.createdAt)),
    create: async (invite) => {
      const [row] = await db.insert(invitation).values(invite).returning({ id: invitation.id });
      const [created] = await select().where(eq(invitation.id, row?.id ?? ""));
      if (!created) {
        throw new Error("Invite was not saved");
      }
      return created;
    },
    removePendingFor: async (email) => {
      await db.delete(invitation).where(and(eq(invitation.email, email), pending()));
    },
    remove: async (id) => {
      const rows = await db
        .delete(invitation)
        .where(and(eq(invitation.id, id), pending()))
        .returning({ id: invitation.id });
      return rows.length > 0;
    },
    findPending: async (tokenHash) => {
      const [row] = await select().where(and(eq(invitation.tokenHash, tokenHash), pending()));
      return row;
    },
    // Marks the invite used before the account exists, so two people can't accept one link.
    claim: async (id) => {
      const rows = await db
        .update(invitation)
        .set({ acceptedAt: new Date() })
        .where(and(eq(invitation.id, id), pending()))
        .returning({ id: invitation.id });
      return rows.length > 0;
    },
    release: async (id) => {
      await db.update(invitation).set({ acceptedAt: null }).where(eq(invitation.id, id));
    },
  };
}
