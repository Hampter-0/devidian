import {
  and,
  chatMessage,
  chatRoom,
  chatSeat,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  max,
  notExists,
  or,
  sql,
  user,
  type Database,
} from "@devidian/db";
import type { Person } from "@devidian/shared";

export interface RoomRow {
  id: string;
  projectId: string | null;
  teamId: string | null;
}

export interface SeatRow {
  roomId: string;
  readAt: Date;
  muted: boolean;
  unread: number;
  lastMessageAt: Date | null;
}

export interface ChatRoomsRepository {
  // Makes the channels that aren't there yet.
  ensure: (projectIds: string[], teamIds: string[]) => Promise<void>;
  channels: (projectIds: string[], teamIds: string[]) => Promise<RoomRow[]>;
  // Rooms this person has with others. An empty one only shows to who started it.
  directs: (userId: string) => Promise<string[]>;
  // Who are in these rooms, by room.
  directPeople: (roomIds: string[]) => Promise<Map<string, Person[]>>;
  // Everyone but guests, by id.
  people: () => Promise<Map<string, Person>>;
  seats: (userId: string, roomIds: string[]) => Promise<Map<string, SeatRow>>;
  startDirect: (userIds: string[], createdById: string) => Promise<string>;
  mute: (roomId: string, userId: string, muted: boolean) => Promise<void>;
  // Up to this message, or up to just before it. Reading on never makes less of it read.
  read: (roomId: string, userId: string, messageId: string, unread: boolean) => Promise<void>;
  muters: (roomId: string) => Promise<string[]>;
  // Rooms of people who are all gone.
  removeEmpty: () => Promise<void>;
}

const person = { id: user.id, name: user.name, image: user.image };

export function createChatRoomsRepository(db: Database): ChatRoomsRepository {
  return {
    ensure: async (projectIds, teamIds) => {
      const rows = [
        ...projectIds.map((projectId) => ({ projectId })),
        ...teamIds.map((teamId) => ({ teamId })),
      ];
      if (rows.length > 0) {
        await db.insert(chatRoom).values(rows).onConflictDoNothing();
      }
    },
    channels: (projectIds, teamIds) =>
      db
        .select({ id: chatRoom.id, projectId: chatRoom.projectId, teamId: chatRoom.teamId })
        .from(chatRoom)
        .where(or(inArray(chatRoom.projectId, projectIds), inArray(chatRoom.teamId, teamIds))),
    directs: async (userId) => {
      const written = db
        .select({ one: sql`1` })
        .from(chatMessage)
        .where(eq(chatMessage.roomId, chatRoom.id));
      const rows = await db
        .select({ id: chatRoom.id })
        .from(chatRoom)
        .innerJoin(chatSeat, eq(chatSeat.roomId, chatRoom.id))
        .where(
          and(
            isNotNull(chatRoom.directKey),
            eq(chatSeat.userId, userId),
            or(eq(chatRoom.createdById, userId), exists(written)),
          ),
        );
      return rows.map(({ id }) => id);
    },
    directPeople: async (roomIds) => {
      const rows = await db
        .select({ roomId: chatSeat.roomId, person })
        .from(chatSeat)
        .innerJoin(user, eq(user.id, chatSeat.userId))
        .where(inArray(chatSeat.roomId, roomIds))
        .orderBy(user.name);
      return new Map(
        roomIds.map((id) => [
          id,
          rows.filter(({ roomId }) => roomId === id).map((row) => row.person),
        ]),
      );
    },
    people: async () => {
      const rows = await db
        .select(person)
        .from(user)
        .where(sql`${user.role} <> 'guest'`)
        .orderBy(user.name);
      return new Map(rows.map((row) => [row.id, row]));
    },
    seats: async (userId, roomIds) => {
      // What was said before someone was here isn't new to them.
      const readAt = sql`coalesce(${chatSeat.readAt}, ${user.createdAt})`;
      const isNew = sql`${chatMessage.createdAt} > ${readAt}
        and ${chatMessage.authorId} is distinct from ${user.id}`;
      const rows = await db
        .select({
          roomId: chatRoom.id,
          readAt: sql`${readAt}`.mapWith(user.createdAt),
          muted: sql<boolean>`coalesce(${chatSeat.muted}, false)`,
          unread: sql<number>`(count(${chatMessage.id}) filter (where ${isNew}))::int`,
          lastMessageAt: max(chatMessage.createdAt),
        })
        .from(chatRoom)
        .innerJoin(user, eq(user.id, userId))
        .leftJoin(chatSeat, and(eq(chatSeat.roomId, chatRoom.id), eq(chatSeat.userId, userId)))
        .leftJoin(
          chatMessage,
          and(
            eq(chatMessage.roomId, chatRoom.id),
            isNull(chatMessage.parentId),
            isNull(chatMessage.deletedAt),
          ),
        )
        .where(inArray(chatRoom.id, roomIds))
        .groupBy(chatRoom.id, chatSeat.readAt, chatSeat.muted, user.createdAt, user.id);
      return new Map(rows.map((row) => [row.roomId, row]));
    },
    startDirect: async (userIds, createdById) => {
      const directKey = [...userIds].sort().join(" ");
      return db.transaction(async (tx) => {
        const [made] = await tx
          .insert(chatRoom)
          .values({ directKey, createdById })
          .onConflictDoNothing()
          .returning({ id: chatRoom.id });
        if (made) {
          await tx.insert(chatSeat).values(userIds.map((userId) => ({ roomId: made.id, userId })));
          return made.id;
        }
        // Someone else may have opened it before without writing, so it has to show for both.
        const [found] = await tx
          .update(chatRoom)
          .set({ createdById })
          .where(eq(chatRoom.directKey, directKey))
          .returning({ id: chatRoom.id });
        if (!found) {
          throw new Error("Could not start the chat");
        }
        return found.id;
      });
    },
    mute: async (roomId, userId, muted) => {
      await db
        .insert(chatSeat)
        .values({ roomId, userId, muted })
        .onConflictDoUpdate({ target: [chatSeat.roomId, chatSeat.userId], set: { muted } });
    },
    read: async (roomId, userId, messageId, unread) => {
      const [message] = await db
        .select({ createdAt: chatMessage.createdAt })
        .from(chatMessage)
        .where(and(eq(chatMessage.id, messageId), eq(chatMessage.roomId, roomId)));
      if (!message) {
        return;
      }
      let readAt = message.createdAt;
      let set: { readAt: Date | ReturnType<typeof sql> } = {
        readAt: sql`greatest(${chatSeat.readAt}, excluded.read_at)`,
      };
      if (unread) {
        readAt = new Date(message.createdAt.getTime() - 1);
        set = { readAt };
      }
      await db
        .insert(chatSeat)
        .values({ roomId, userId, readAt })
        .onConflictDoUpdate({ target: [chatSeat.roomId, chatSeat.userId], set });
    },
    muters: async (roomId) => {
      const rows = await db
        .select({ userId: chatSeat.userId })
        .from(chatSeat)
        .where(and(eq(chatSeat.roomId, roomId), chatSeat.muted));
      return rows.map(({ userId }) => userId);
    },
    removeEmpty: async () => {
      const seats = db
        .select({ one: sql`1` })
        .from(chatSeat)
        .where(eq(chatSeat.roomId, chatRoom.id));
      await db.delete(chatRoom).where(and(isNotNull(chatRoom.directKey), notExists(seats)));
    },
  };
}
