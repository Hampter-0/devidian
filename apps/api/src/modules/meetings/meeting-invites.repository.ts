import { and, eq, lt, meetingInvite, type Database } from "@devidian/db";

export interface SentInvite {
  meetingId: string;
  userId: string;
  sequence: number;
}

export interface MeetingInvitesRepository {
  list: () => Promise<SentInvite[]>;
  // Notes that this version goes out; false when another server is sending it.
  claim: (invite: SentInvite) => Promise<boolean>;
  // Notes that they get a cancellation; false when another server is sending it.
  release: (invite: Pick<SentInvite, "meetingId" | "userId">) => Promise<boolean>;
  // For when sending failed.
  put: (invite: SentInvite) => Promise<void>;
}

export function createMeetingInvitesRepository(db: Database): MeetingInvitesRepository {
  const target = [meetingInvite.meetingId, meetingInvite.userId];
  const of = ({ meetingId, userId }: Pick<SentInvite, "meetingId" | "userId">) =>
    and(eq(meetingInvite.meetingId, meetingId), eq(meetingInvite.userId, userId));

  return {
    list: () => db.select().from(meetingInvite),
    claim: async (invite) => {
      const claimed = await db
        .insert(meetingInvite)
        .values(invite)
        .onConflictDoUpdate({
          target,
          set: { sequence: invite.sequence },
          setWhere: lt(meetingInvite.sequence, invite.sequence),
        })
        .returning({ userId: meetingInvite.userId });
      return claimed.length > 0;
    },
    release: async (invite) => {
      const gone = await db
        .delete(meetingInvite)
        .where(of(invite))
        .returning({ userId: meetingInvite.userId });
      return gone.length > 0;
    },
    put: async (invite) => {
      await db
        .insert(meetingInvite)
        .values(invite)
        .onConflictDoUpdate({ target, set: { sequence: invite.sequence } });
    },
  };
}
