import {
  and,
  desc,
  eq,
  ne,
  or,
  project,
  sql,
  storedFile,
  task,
  taskAttachment,
  taskStory,
  ilike,
  type Database,
  type SQL,
} from "@devidian/db";
import type { TaskLink } from "@devidian/shared";
import { linkColumns, toLink } from "../tasks/task-extras.js";
import { hasAll, pattern, type Page } from "./matching.js";

export interface TaskMatch {
  link: TaskLink;
  description: string;
  // The newest comment with one of the words.
  comment: string | null;
}

export interface FileMatch {
  id: string;
  name: string;
  size: number;
  createdAt: Date;
}

export interface TaskSearchRepository {
  tasks: (words: string[], page: Page) => Promise<TaskMatch[]>;
  files: (words: string[], page: Page) => Promise<(FileMatch & { link: TaskLink })[]>;
}

const REFERENCE = /^(?:([a-z][a-z0-9]*)-|#)?(\d{1,9})$/;

// Someone who types DEV-12, or only 12, wants that task.
function isReference(words: string[]): SQL {
  const [, key, number] = REFERENCE.exec(words.join(" ")) ?? [];
  if (!number) {
    // Unlike `false`, this can also be sorted by.
    return sql`1 = 0`;
  }
  const isNumber = eq(task.number, Number(number));
  if (!key) {
    return isNumber;
  }
  return sql`(${isNumber} and ${eq(project.key, key.toUpperCase())})`;
}

const isComment = sql`${taskStory.taskId} = ${task.id} and ${taskStory.kind} = 'comment'`;

function inComment(word: string) {
  return sql`exists (select 1 from ${taskStory} where ${isComment} and ${ilike(taskStory.text, pattern(word))})`;
}

export function createTaskSearchRepository(db: Database): TaskSearchRepository {
  return {
    tasks: async (words, { limit, offset }) => {
      const reference = isReference(words);
      const inTitle = hasAll(words, [task.title]);
      const anyWord = or(...words.map((word) => ilike(taskStory.text, pattern(word))));
      const rows = await db
        .select({
          link: linkColumns,
          description: task.description,
          comment: sql<string | null>`(
            select ${taskStory.text} from ${taskStory} where ${isComment} and ${anyWord}
            order by ${taskStory.createdAt} desc limit 1
          )`,
        })
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .where(or(reference, hasAll(words, [task.title, task.description], inComment)))
        .orderBy(
          desc(reference),
          sql`${inTitle} desc`,
          sql`${task.completedAt} is not null`,
          desc(task.updatedAt),
          task.id,
        )
        .limit(limit)
        .offset(offset);
      return rows.map(({ link, ...row }) => ({ ...row, link: toLink(link) }));
    },
    files: async (words, { limit, offset }) => {
      const rows = await db
        .select({
          id: taskAttachment.id,
          name: taskAttachment.name,
          size: storedFile.size,
          createdAt: taskAttachment.createdAt,
          link: linkColumns,
        })
        .from(taskAttachment)
        .innerJoin(storedFile, eq(storedFile.id, taskAttachment.fileId))
        .innerJoin(task, eq(task.id, taskAttachment.taskId))
        .innerJoin(project, eq(project.id, task.projectId))
        .where(and(hasAll(words, [taskAttachment.name]), ne(taskAttachment.place, "draft")))
        .orderBy(desc(taskAttachment.createdAt), taskAttachment.id)
        .limit(limit)
        .offset(offset);
      return rows.map(({ link, ...row }) => ({ ...row, link: toLink(link) }));
    },
  };
}
