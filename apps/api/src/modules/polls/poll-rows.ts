import {
  asc,
  desc,
  eq,
  inArray,
  poll,
  pollArgument,
  pollOption,
  pollVote,
  project,
  user,
  type Database,
  type SQL,
} from "@devidian/db";
import type { Person, Poll } from "@devidian/shared";

export type StoredPoll = Omit<Poll, "mayEdit"> & { chatMessageId: string | null };

type Row = Awaited<ReturnType<typeof selectPolls>>[number];

async function selectPolls(db: Database, where: SQL | undefined) {
  const rows = await db
    .select({ row: poll, projectKey: project.key })
    .from(poll)
    .leftJoin(project, eq(project.id, poll.projectId))
    .where(where)
    .orderBy(desc(poll.createdAt), desc(poll.id));
  return rows.map(({ row, projectKey }) => ({ ...row, projectKey }));
}

async function partsOf(db: Database, rows: Row[]) {
  const options = await db
    .select()
    .from(pollOption)
    .where(
      inArray(
        pollOption.pollId,
        rows.map(({ id }) => id),
      ),
    )
    .orderBy(asc(pollOption.position), asc(pollOption.id));
  const optionIds = options.map(({ id }) => id);
  const [votes, reasons] = await Promise.all([
    db
      .select()
      .from(pollVote)
      .where(inArray(pollVote.optionId, optionIds))
      .orderBy(asc(pollVote.createdAt), asc(pollVote.userId)),
    db
      .select()
      .from(pollArgument)
      .where(inArray(pollArgument.optionId, optionIds))
      .orderBy(asc(pollArgument.createdAt), asc(pollArgument.id)),
  ]);
  const ids = [
    ...rows.flatMap(({ authorId, outcomeById }) => [authorId, outcomeById]),
    ...votes.map(({ userId }) => userId),
    ...reasons.map(({ authorId }) => authorId),
  ].filter((id) => id !== null);
  const people = await db
    .select({ id: user.id, name: user.name, image: user.image })
    .from(user)
    .where(inArray(user.id, [...new Set(ids)]));
  return { options, votes, reasons, people: new Map(people.map((one) => [one.id, one])) };
}

type Parts = Awaited<ReturnType<typeof partsOf>>;

function outcomeOf(row: Row, people: Map<string, Person>): Poll["outcome"] {
  if (!row.outcomeId || !row.outcomeAt) {
    return null;
  }
  return {
    optionId: row.outcomeId,
    reason: row.outcomeReason,
    by: people.get(row.outcomeById ?? "") ?? null,
    at: row.outcomeAt.toISOString(),
  };
}

export function isClosed(
  row: Pick<Row, "closedAt" | "closesAt" | "outcomeId">,
  now: Date = new Date(),
) {
  const over = row.closesAt !== null && row.closesAt <= now;
  return over || row.closedAt !== null || row.outcomeId !== null;
}

function toPoll(row: Row, { options, votes, reasons, people }: Parts, viewerId: string) {
  const own = options.filter(({ pollId }) => pollId === row.id);
  const ownIds = new Set(own.map(({ id }) => id));
  const cast = votes.filter(({ optionId }) => ownIds.has(optionId));
  function votersOf(optionId: string) {
    if (row.anonymous) {
      return [];
    }
    return cast
      .filter((vote) => vote.optionId === optionId)
      .flatMap(({ userId }) => people.get(userId) ?? []);
  }
  return {
    id: row.id,
    projectKey: row.projectKey,
    noteId: row.noteId,
    chatMessageId: row.chatMessageId,
    question: row.question,
    description: row.description,
    multiple: row.multiple,
    anonymous: row.anonymous,
    open: row.open,
    author: people.get(row.authorId ?? "") ?? null,
    createdAt: row.createdAt.toISOString(),
    closesAt: row.closesAt?.toISOString() ?? null,
    closed: isClosed(row),
    options: own.map(({ id, text }) => ({
      id,
      text,
      votes: cast.filter(({ optionId }) => optionId === id).length,
      voters: votersOf(id),
      arguments: reasons
        .filter(({ optionId }) => optionId === id)
        .map((one) => ({
          id: one.id,
          pro: one.pro,
          text: one.text,
          author: people.get(one.authorId ?? "") ?? null,
        })),
    })),
    voterCount: new Set(cast.map(({ userId }) => userId)).size,
    mine: cast.filter(({ userId }) => userId === viewerId).map(({ optionId }) => optionId),
    outcome: outcomeOf(row, people),
  };
}

// Newest first, as this person may see them.
export async function readPolls(
  db: Database,
  where: SQL | undefined,
  viewerId: string,
): Promise<StoredPoll[]> {
  const rows = await selectPolls(db, where);
  if (rows.length === 0) {
    return [];
  }
  const parts = await partsOf(db, rows);
  return rows.map((row) => toPoll(row, parts, viewerId));
}
