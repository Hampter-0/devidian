import {
  and,
  desc,
  eq,
  gt,
  inArray,
  invitation,
  invitationTeam,
  isNull,
  sql,
  user,
  type Database,
} from "@devidian/db";
import type { Role } from "@devidian/shared";

export interface InviteRow {
  id: string;
  email: string | null;
  role: Role;
  invitedBy: string | null;
  selfRegistered: boolean;
  teamIds: string[];
  maxUses: number;
  uses: number;
  expiresAt: Date;
}

export interface NewInvite {
  email: string | null;
  role: Role;
  tokenHash: string;
  invitedById: string | null;
  selfRegistered?: boolean;
  maxUses?: number;
  expiresAt: Date;
  teamIds: string[];
}

export interface InvitesRepository {
  listPending: () => Promise<InviteRow[]>;
  create: (invite: NewInvite) => Promise<InviteRow>;
  removePendingFor: (email: string) => Promise<void>;
  // Those people asked for themselves, of one address or all of them.
  removeSelfRegistered: (email?: string) => Promise<void>;
  remove: (id: string) => Promise<boolean>;
  findPending: (tokenHash: string) => Promise<InviteRow | undefined>;
  claim: (id: string) => Promise<boolean>;
  release: (id: string) => Promise<void>;
  teamIdsFor: (tokenHash: string) => Promise<string[]>;
}

const columns = {
  id: invitation.id,
  email: invitation.email,
  role: invitation.role,
  invitedBy: user.name,
  selfRegistered: invitation.selfRegistered,
  maxUses: invitation.maxUses,
  uses: invitation.uses,
  expiresAt: invitation.expiresAt,
};

function pending() {
  return and(isNull(invitation.acceptedAt), gt(invitation.expiresAt, new Date()));
}

export function createInvitesRepository(db: Database): InvitesRepository {
  function select() {
    return db.select(columns).from(invitation).leftJoin(user, eq(invitation.invitedById, user.id));
  }

  async function withTeams(rows: Omit<InviteRow, "teamIds">[]): Promise<InviteRow[]> {
    if (rows.length === 0) {
      return [];
    }
    const links = await db
      .select()
      .from(invitationTeam)
      .where(
        inArray(
          invitationTeam.invitationId,
          rows.map((row) => row.id),
        ),
      );
    return rows.map((row) => ({
      ...row,
      teamIds: links.filter((link) => link.invitationId === row.id).map((link) => link.teamId),
    }));
  }

  return {
    listPending: async () =>
      withTeams(await select().where(pending()).orderBy(desc(invitation.createdAt))),
    create: async ({ teamIds, ...invite }) => {
      const [row] = await db.insert(invitation).values(invite).returning({ id: invitation.id });
      const id = row?.id ?? "";
      if (teamIds.length > 0) {
        await db
          .insert(invitationTeam)
          .values(teamIds.map((teamId) => ({ invitationId: id, teamId })));
      }
      const [created] = await withTeams(await select().where(eq(invitation.id, id)));
      if (!created) {
        throw new Error("Invite was not saved");
      }
      return created;
    },
    removePendingFor: async (email) => {
      await db.delete(invitation).where(and(eq(invitation.email, email), pending()));
    },
    removeSelfRegistered: async (email) => {
      const conditions = [eq(invitation.selfRegistered, true), pending()];
      if (email) {
        conditions.push(eq(invitation.email, email));
      }
      await db.delete(invitation).where(and(...conditions));
    },
    remove: async (id) => {
      const rows = await db
        .delete(invitation)
        .where(and(eq(invitation.id, id), pending()))
        .returning({ id: invitation.id });
      return rows.length > 0;
    },
    findPending: async (tokenHash) => {
      const rows = await select().where(and(eq(invitation.tokenHash, tokenHash), pending()));
      return (await withTeams(rows))[0];
    },
    // Also for accepted invites: GitHub sign-up adds the teams right after it used the invite.
    teamIdsFor: async (tokenHash) => {
      const [row] = await withTeams(await select().where(eq(invitation.tokenHash, tokenHash)));
      return row?.teamIds ?? [];
    },
    // Counts someone before their account exists, so no more people join than it is for.
    claim: async (id) => {
      const rows = await db
        .update(invitation)
        .set({
          uses: sql`${invitation.uses} + 1`,
          acceptedAt: sql`case when ${invitation.uses} + 1 >= ${invitation.maxUses} then now() end`,
        })
        .where(and(eq(invitation.id, id), pending()))
        .returning({ id: invitation.id });
      return rows.length > 0;
    },
    release: async (id) => {
      await db
        .update(invitation)
        .set({ uses: sql`${invitation.uses} - 1`, acceptedAt: null })
        .where(eq(invitation.id, id));
    },
  };
}
