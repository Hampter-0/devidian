import { project, task } from "@devidian/db";
import {
  CARD_IMAGE_MODES,
  repeatSchema,
  type Approval,
  type Label,
  type Person,
  type Task,
  type TaskPriority,
  type TaskType,
} from "@devidian/shared";
import type { TaskFields } from "../fields/field-compute.js";
import type { TaskExtras } from "./task-extras.js";

export const taskColumns = {
  id: task.id,
  projectKey: project.key,
  number: task.number,
  sectionId: task.sectionId,
  parentId: task.parentId,
  position: task.position,
  title: task.title,
  description: task.description,
  completedAt: task.completedAt,
  dueDate: task.dueDate,
  startDate: task.startDate,
  dueTime: task.dueTime,
  startTime: task.startTime,
  repeat: task.repeat,
  type: task.type,
  approval: task.approval,
  isPublic: task.isPublic,
  cardImage: task.cardImage,
  priority: task.priority,
  estimate: task.estimate,
  createdById: task.createdById,
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
};

export interface TaskRow {
  id: string;
  projectKey: string;
  number: number;
  sectionId: string | null;
  parentId: string | null;
  position: number;
  title: string;
  description: string;
  completedAt: Date | null;
  dueDate: string | null;
  startDate: string | null;
  dueTime: string | null;
  startTime: string | null;
  repeat: unknown;
  type: TaskType;
  approval: Approval;
  isPublic: boolean;
  cardImage: string;
  priority: TaskPriority;
  estimate: number | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const NO_FIELDS: TaskFields = { fields: {}, fieldLabels: {} };
const NO_EXTRAS: TaskExtras = {
  projects: [],
  sprint: null,
  collaborators: [],
  likes: [],
  commentCount: 0,
  files: { count: 0, images: [] },
  blockedBy: [],
  blocking: [],
};

// A chosen image that was deleted since leaves the choice to the board again.
function cardImageOf({ cardImage }: TaskRow, images: Task["images"]) {
  if (
    CARD_IMAGE_MODES.some((mode) => mode === cardImage) ||
    images.some(({ id }) => id === cardImage)
  ) {
    return cardImage;
  }
  return "board";
}

export function toTask(
  row: TaskRow,
  assignees: Person[],
  labels: Label[],
  custom: TaskFields = NO_FIELDS,
  { files, ...extras }: TaskExtras = NO_EXTRAS,
): Task {
  return {
    id: row.id,
    projectKey: row.projectKey,
    number: row.number,
    sectionId: row.sectionId,
    parentId: row.parentId,
    position: row.position,
    title: row.title,
    description: row.description,
    completed: row.completedAt !== null,
    assignees,
    labels,
    dueDate: row.dueDate,
    startDate: row.startDate,
    dueTime: row.dueTime,
    startTime: row.startTime,
    repeat: repeatSchema.nullable().parse(row.repeat),
    type: row.type,
    approval: row.approval,
    isPublic: row.isPublic,
    priority: row.priority,
    estimate: row.estimate,
    completedAt: row.completedAt?.toISOString() ?? null,
    createdById: row.createdById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    attachmentCount: files.count,
    images: files.images,
    cardImage: cardImageOf(row, files.images),
    ...custom,
    ...extras,
  };
}
