import {
  and,
  chatMessage,
  eq,
  inArray,
  isNull,
  note,
  poll,
  pollArgument,
  pollOption,
  pollVote,
  project,
  sql,
  type Database,
} from "@devidian/db";
import {
  POLL_OPTIONS_MAX,
  type NewPoll,
  type PollArgumentInput,
  type PollOutcomeInput,
  type UpdatePollInput,
} from "@devidian/shared";
import { isClosed, readPolls, type StoredPoll } from "./poll-rows.js";

type Place = { projectId: string } | { chatMessageId: string } | { noteId: string };
type Writer = Pick<Database, "insert">;

export interface PollHome {
  id: string;
  authorId: string | null;
  open: boolean;
  outcomeId: string | null;
  projectKey: string | null;
  roomId: string | null;
  note: { id: string; vaultId: string; folderId: string | null } | null;
}

// What someone may only do while people can vote; false once that is over.
type WhileOpen = Promise<boolean>;

export interface PollsRepository {
  create: (place: Place, input: NewPoll, authorId: string) => Promise<string>;
  // Undefined when it is gone, or the message it was in.
  home: (id: string) => Promise<PollHome | undefined>;
  find: (id: string, viewerId: string) => Promise<StoredPoll | undefined>;
  ofProject: (projectId: string, viewerId: string) => Promise<StoredPoll[]>;
  // By the id of the message.
  ofMessages: (messageIds: string[], viewerId: string) => Promise<Map<string, StoredPoll>>;
  update: (id: string, changes: UpdatePollInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
  vote: (id: string, userId: string, optionIds: string[]) => WhileOpen;
  addOption: (id: string, text: string) => WhileOpen;
  renameOption: (id: string, optionId: string, text: string) => WhileOpen;
  removeOption: (id: string, optionId: string) => WhileOpen;
  addArgument: (
    id: string,
    optionId: string,
    input: PollArgumentInput,
    authorId: string,
  ) => WhileOpen;
  removeArgument: (id: string, argumentId: string, authorId: string) => WhileOpen;
  // False when it isn't one of the options.
  decide: (id: string, input: PollOutcomeInput, userId: string) => Promise<boolean>;
  reopen: (id: string) => Promise<void>;
}

function dateOrNull(moment: string | null) {
  if (moment === null) {
    return null;
  }
  return new Date(moment);
}

export async function insertPoll(db: Writer, place: Place, input: NewPoll, authorId: string) {
  const { options, closesAt, ...fields } = input;
  const [made] = await db
    .insert(poll)
    .values({ ...fields, ...place, authorId, closesAt: dateOrNull(closesAt) })
    .returning({ id: poll.id });
  if (!made) {
    throw new Error("Could not make the poll");
  }
  if (options.length > 0) {
    await db
      .insert(pollOption)
      .values(options.map((text, position) => ({ pollId: made.id, text, position })));
  }
  return made.id;
}

export function createPollsRepository(db: Database): PollsRepository {
  // Waits for whoever closes it at the same moment.
  function whileOpen(
    id: string,
    work: (
      tx: Parameters<Parameters<Database["transaction"]>[0]>[0],
      row: typeof poll.$inferSelect,
      optionIds: string[],
    ) => Promise<boolean>,
  ) {
    return db.transaction(async (tx) => {
      const [row] = await tx.select().from(poll).where(eq(poll.id, id)).for("update");
      if (!row || isClosed(row)) {
        return false;
      }
      const options = await tx
        .select({ id: pollOption.id })
        .from(pollOption)
        .where(eq(pollOption.pollId, id));
      return work(
        tx,
        row,
        options.map((one) => one.id),
      );
    });
  }

  return {
    create: (place, input, authorId) =>
      db.transaction((tx) => insertPoll(tx, place, input, authorId)),
    home: async (id) => {
      const [row] = await db
        .select({
          id: poll.id,
          authorId: poll.authorId,
          open: poll.open,
          outcomeId: poll.outcomeId,
          projectKey: project.key,
          roomId: chatMessage.roomId,
          note: { id: note.id, vaultId: note.vaultId, folderId: note.folderId },
        })
        .from(poll)
        .leftJoin(project, eq(project.id, poll.projectId))
        .leftJoin(
          chatMessage,
          and(eq(chatMessage.id, poll.chatMessageId), isNull(chatMessage.deletedAt)),
        )
        .leftJoin(note, eq(note.id, poll.noteId))
        .where(eq(poll.id, id));
      return row;
    },
    find: async (id, viewerId) => (await readPolls(db, eq(poll.id, id), viewerId))[0],
    ofProject: (projectId, viewerId) => readPolls(db, eq(poll.projectId, projectId), viewerId),
    ofMessages: async (messageIds, viewerId) => {
      if (messageIds.length === 0) {
        return new Map();
      }
      const found = await readPolls(db, inArray(poll.chatMessageId, messageIds), viewerId);
      return new Map(found.map((one) => [one.chatMessageId ?? "", one]));
    },
    update: async (id, { closed, closesAt, ...changes }) => {
      let closing: Partial<typeof poll.$inferInsert> = {};
      if (closesAt !== undefined) {
        closing = { closesAt: dateOrNull(closesAt) };
      }
      if (closed === true) {
        closing = { closedAt: new Date() };
      }
      if (closed === false) {
        closing = { closedAt: null, closesAt: null };
      }
      await db
        .update(poll)
        .set({ ...changes, ...closing, updatedAt: new Date() })
        .where(eq(poll.id, id));
    },
    remove: async (id) => {
      await db.delete(poll).where(eq(poll.id, id));
    },
    vote: (id, userId, optionIds) =>
      whileOpen(id, async (tx, { multiple }, all) => {
        const chosen = [...new Set(optionIds)];
        if ((!multiple && chosen.length > 1) || !chosen.every((one) => all.includes(one))) {
          return false;
        }
        await tx
          .delete(pollVote)
          .where(and(inArray(pollVote.optionId, all), eq(pollVote.userId, userId)));
        if (chosen.length > 0) {
          await tx.insert(pollVote).values(chosen.map((optionId) => ({ optionId, userId })));
        }
        return true;
      }),
    addOption: (id, text) =>
      whileOpen(id, async (tx, _row, all) => {
        if (all.length >= POLL_OPTIONS_MAX) {
          return false;
        }
        const next = sql`(select coalesce(max(${pollOption.position}), -1) + 1 from ${pollOption} where ${pollOption.pollId} = ${id})`;
        await tx.insert(pollOption).values({ pollId: id, text, position: next });
        return true;
      }),
    renameOption: (id, optionId, text) =>
      whileOpen(id, async (tx) => {
        const changed = await tx
          .update(pollOption)
          .set({ text })
          .where(and(eq(pollOption.id, optionId), eq(pollOption.pollId, id)))
          .returning({ id: pollOption.id });
        return changed.length > 0;
      }),
    removeOption: (id, optionId) =>
      whileOpen(id, async (tx) => {
        const gone = await tx
          .delete(pollOption)
          .where(and(eq(pollOption.id, optionId), eq(pollOption.pollId, id)))
          .returning({ id: pollOption.id });
        return gone.length > 0;
      }),
    addArgument: (id, optionId, input, authorId) =>
      whileOpen(id, async (tx, _row, all) => {
        if (!all.includes(optionId)) {
          return false;
        }
        await tx.insert(pollArgument).values({ optionId, authorId, ...input });
        return true;
      }),
    removeArgument: (id, argumentId, authorId) =>
      whileOpen(id, async (tx, _row, all) => {
        const gone = await tx
          .delete(pollArgument)
          .where(
            and(
              eq(pollArgument.id, argumentId),
              eq(pollArgument.authorId, authorId),
              inArray(pollArgument.optionId, all),
            ),
          )
          .returning({ id: pollArgument.id });
        return gone.length > 0;
      }),
    decide: async (id, { optionId, reason }, userId) => {
      const [option] = await db
        .select({ id: pollOption.id })
        .from(pollOption)
        .where(and(eq(pollOption.id, optionId), eq(pollOption.pollId, id)));
      if (!option) {
        return false;
      }
      await db
        .update(poll)
        .set({
          outcomeId: optionId,
          outcomeReason: reason,
          outcomeById: userId,
          outcomeAt: new Date(),
        })
        .where(eq(poll.id, id));
      return true;
    },
    reopen: async (id) => {
      await db
        .update(poll)
        .set({
          outcomeId: null,
          outcomeReason: "",
          outcomeById: null,
          outcomeAt: null,
          closedAt: null,
          closesAt: null,
        })
        .where(eq(poll.id, id));
    },
  };
}
