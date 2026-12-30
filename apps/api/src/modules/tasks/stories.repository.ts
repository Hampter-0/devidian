import {
  and,
  asc,
  eq,
  inArray,
  storyReaction,
  taskAttachment,
  taskStory,
  user,
  type Database,
} from "@devidian/db";
import type { Story, StoryKind } from "@devidian/shared";
import { selectAttachments } from "../attachments/attachment-rows.js";

export interface CommentPlace {
  kind: StoryKind;
  taskId: string;
  text: string;
  parentId: string | null;
}

export interface StoriesRepository {
  list: (taskId: string) => Promise<Story[]>;
  add: (
    taskId: string,
    // Null for what didn't come from a person here.
    authorId: string | null,
    kind: StoryKind,
    text?: string,
    parentId?: string,
  ) => Promise<string>;
  // Where a comment or an added file is; nothing for anything else.
  place: (storyId: string) => Promise<CommentPlace | undefined>;
  // Only your own comments; false when there is none.
  edit: (storyId: string, authorId: string, text: string) => Promise<boolean>;
  // Only of this author; of anyone when that is left out.
  remove: (storyId: string, authorId?: string) => Promise<boolean>;
  pin: (storyId: string, pinned: boolean) => Promise<void>;
  react: (storyId: string, userId: string, emoji: string, on: boolean) => Promise<void>;
}

function withReaction(reactions: Story["reactions"], emoji: string, userId: string) {
  const found = reactions.find((reaction) => reaction.emoji === emoji);
  if (!found) {
    return [...reactions, { emoji, userIds: [userId] }];
  }
  found.userIds.push(userId);
  return reactions;
}

export function createStoriesRepository(db: Database): StoriesRepository {
  function commentBy(storyId: string, authorId?: string) {
    const by = [];
    if (authorId !== undefined) {
      by.push(eq(taskStory.authorId, authorId));
    }
    return and(eq(taskStory.id, storyId), ...by, eq(taskStory.kind, "comment"));
  }

  async function reactionsByStory(ids: string[]) {
    const byStory = new Map<string, Story["reactions"]>();
    if (ids.length === 0) {
      return byStory;
    }
    const rows = await db
      .select()
      .from(storyReaction)
      .where(inArray(storyReaction.storyId, ids))
      .orderBy(asc(storyReaction.createdAt));
    for (const { storyId, emoji, userId } of rows) {
      byStory.set(storyId, withReaction(byStory.get(storyId) ?? [], emoji, userId));
    }
    return byStory;
  }

  return {
    list: async (taskId) => {
      const rows = await db
        .select({ story: taskStory, author: { id: user.id, name: user.name, image: user.image } })
        .from(taskStory)
        .leftJoin(user, eq(user.id, taskStory.authorId))
        .where(eq(taskStory.taskId, taskId))
        .orderBy(asc(taskStory.createdAt), asc(taskStory.kind));
      const reactions = await reactionsByStory(rows.map(({ story }) => story.id));
      const files = await selectAttachments(db, eq(taskAttachment.taskId, taskId));
      return rows.map(({ story, author }) => ({
        id: story.id,
        kind: story.kind,
        text: story.text,
        author,
        createdAt: story.createdAt.toISOString(),
        editedAt: story.editedAt?.toISOString() ?? null,
        parentId: story.parentId,
        pinned: story.pinned,
        reactions: reactions.get(story.id) ?? [],
        attachments: files.filter((file) => file.storyId === story.id),
      }));
    },
    add: async (taskId, authorId, kind, text = "", parentId) => {
      const [row] = await db
        .insert(taskStory)
        .values({ taskId, authorId, kind, text, parentId })
        .returning({ id: taskStory.id });
      if (!row) {
        throw new Error("Could not add the story");
      }
      return row.id;
    },
    place: async (storyId) => {
      const [found] = await db
        .select({
          taskId: taskStory.taskId,
          kind: taskStory.kind,
          text: taskStory.text,
          parentId: taskStory.parentId,
        })
        .from(taskStory)
        .where(and(eq(taskStory.id, storyId), inArray(taskStory.kind, ["comment", "attached"])));
      return found;
    },
    edit: async (storyId, authorId, text) => {
      const rows = await db
        .update(taskStory)
        .set({ text, editedAt: new Date() })
        .where(commentBy(storyId, authorId))
        .returning({ id: taskStory.id });
      return rows.length > 0;
    },
    remove: async (storyId, authorId) => {
      const rows = await db
        .delete(taskStory)
        .where(commentBy(storyId, authorId))
        .returning({ id: taskStory.id });
      return rows.length > 0;
    },
    pin: async (storyId, pinned) => {
      await db.update(taskStory).set({ pinned }).where(eq(taskStory.id, storyId));
    },
    react: async (storyId, userId, emoji, on) => {
      if (on) {
        await db.insert(storyReaction).values({ storyId, userId, emoji }).onConflictDoNothing();
        return;
      }
      await db
        .delete(storyReaction)
        .where(
          and(
            eq(storyReaction.storyId, storyId),
            eq(storyReaction.userId, userId),
            eq(storyReaction.emoji, emoji),
          ),
        );
    },
  };
}
