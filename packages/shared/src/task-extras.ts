import { z } from "zod";
import { attachmentSchema, COMMENT_FILES_MAX } from "./attachments.js";
import { personSchema } from "./people.js";
import { TASK_TITLE_MAX, taskSchema } from "./tasks.js";

export const COMMENT_MAX = 10_000;

export const STORY_KINDS = [
  "comment",
  "completed",
  "reopened",
  "renamed",
  "assigned",
  "due",
  "project_added",
  "project_removed",
  "public",
  "private",
  "type",
  "approval",
  "merged",
  "attached",
  "sprint",
  "pull_opened",
  "pull_merged",
] as const;
export const storyKindSchema = z.enum(STORY_KINDS);

export const emojiSchema = z
  .string()
  .max(32)
  .regex(/^\p{Extended_Pictographic}/u);

// Who answered a comment with an emoji, by user id.
export const reactionSchema = z.object({ emoji: z.string(), userIds: z.array(z.string()) });

// A comment, or something that happened to the task.
export const storySchema = z.object({
  id: z.string(),
  kind: storyKindSchema,
  text: z.string(),
  // Null when the account is gone.
  author: personSchema.nullable(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
  // The comment this one replies to.
  parentId: z.string().nullable(),
  pinned: z.boolean(),
  reactions: z.array(reactionSchema),
  attachments: z.array(attachmentSchema),
});

const comment = {
  text: z.string().trim().max(COMMENT_MAX),
  // Files uploaded for it as a draft.
  attachmentIds: z.array(z.uuid()).max(COMMENT_FILES_MAX).default([]),
};
// Its text can go when it has files.
export const editCommentSchema = z.object(comment);

export const newCommentSchema = z
  .object({
    ...comment,
    parentId: z.uuid().optional(),
    // The people it names; they follow the task from then on.
    mentionIds: z.array(z.uuid()).max(50).default([]),
  })
  .refine(
    ({ text, attachmentIds }) => text !== "" || attachmentIds.length > 0,
    "Write something first",
  );

// What a copy takes along from the task it is made of.
export const DUPLICATE_PARTS = [
  "description",
  "assignees",
  "subtasks",
  "attachments",
  "labels",
  "collaborators",
  "projects",
  "dates",
  "dependencies",
  "parent",
] as const;
export const duplicatePartSchema = z.enum(DUPLICATE_PARTS);

export const duplicateTaskSchema = z.object({
  title: z.string().trim().min(1, "Give the task a name").max(TASK_TITLE_MAX),
  include: z.array(duplicatePartSchema),
});

export const mergeTaskSchema = z.object({ intoId: z.uuid() });

export const dependencySchema = z.object({
  otherId: z.uuid(),
  // Whether this task waits for the other one, or the other way around.
  kind: z.enum(["blockedBy", "blocking"]),
});

// A task on its own page, with its subtasks.
export const taskPageSchema = z.object({ task: taskSchema, subtasks: z.array(taskSchema) });

export type Story = z.infer<typeof storySchema>;
export type NewCommentInput = z.input<typeof newCommentSchema>;
export type EditCommentInput = z.input<typeof editCommentSchema>;
export type StoryKind = z.infer<typeof storyKindSchema>;
export type DuplicatePart = z.infer<typeof duplicatePartSchema>;
export type DuplicateTaskInput = z.infer<typeof duplicateTaskSchema>;
export type DependencyInput = z.infer<typeof dependencySchema>;
export type TaskPage = z.infer<typeof taskPageSchema>;
