import {
  and,
  asc,
  eq,
  gte,
  isNotNull,
  or,
  pokerSeat,
  pokerTable,
  user,
  type Database,
} from "@devidian/db";
import { pokerDeckSchema, type DealInput, type Person, type PokerDeck } from "@devidian/shared";

export interface StoredPoker {
  taskId: string | null;
  deck: PokerDeck;
  revealed: boolean;
  seats: { person: Person; card: string | null }[];
}

export interface PokerRepository {
  // Notes that they are there, and makes the table when there is none yet.
  sit: (projectId: string, userId: string, now: Date) => Promise<void>;
  // With who was seen since then, and everyone who picked a card.
  find: (projectId: string, since: Date) => Promise<StoredPoker>;
  // False once the cards are turned.
  play: (projectId: string, userId: string, card: string | null) => Promise<boolean>;
  reveal: (projectId: string) => Promise<void>;
  deal: (projectId: string, input: DealInput) => Promise<void>;
}

export function createPokerRepository(db: Database): PokerRepository {
  return {
    sit: async (projectId, userId, now) => {
      await db.insert(pokerTable).values({ projectId }).onConflictDoNothing();
      await db
        .insert(pokerSeat)
        .values({ projectId, userId, seenAt: now })
        .onConflictDoUpdate({
          target: [pokerSeat.projectId, pokerSeat.userId],
          set: { seenAt: now },
        });
    },
    find: async (projectId, since) => {
      const [table] = await db.select().from(pokerTable).where(eq(pokerTable.projectId, projectId));
      const seats = await db
        .select({
          person: { id: user.id, name: user.name, image: user.image },
          card: pokerSeat.card,
        })
        .from(pokerSeat)
        .innerJoin(user, eq(user.id, pokerSeat.userId))
        .where(
          and(
            eq(pokerSeat.projectId, projectId),
            or(gte(pokerSeat.seenAt, since), isNotNull(pokerSeat.card)),
          ),
        )
        .orderBy(asc(user.name), asc(user.id));
      return {
        taskId: table?.taskId ?? null,
        deck: pokerDeckSchema.catch("points").parse(table?.deck),
        revealed: table?.revealed ?? false,
        seats,
      };
    },
    play: (projectId, userId, card) =>
      db.transaction(async (tx) => {
        // Waits for whoever turns the cards at the same moment.
        const [table] = await tx
          .select()
          .from(pokerTable)
          .where(eq(pokerTable.projectId, projectId))
          .for("update");
        if (!table?.taskId || table.revealed) {
          return false;
        }
        await tx
          .update(pokerSeat)
          .set({ card })
          .where(and(eq(pokerSeat.projectId, projectId), eq(pokerSeat.userId, userId)));
        return true;
      }),
    reveal: async (projectId) => {
      await db
        .update(pokerTable)
        .set({ revealed: true })
        .where(and(eq(pokerTable.projectId, projectId), isNotNull(pokerTable.taskId)));
    },
    deal: (projectId, { taskId, deck }) =>
      db.transaction(async (tx) => {
        const next = { taskId, deck, revealed: false };
        await tx
          .insert(pokerTable)
          .values({ projectId, ...next })
          .onConflictDoUpdate({ target: pokerTable.projectId, set: next });
        await tx.update(pokerSeat).set({ card: null }).where(eq(pokerSeat.projectId, projectId));
      }),
  };
}
