import {
  asc,
  eq,
  inArray,
  label,
  project,
  projectMember,
  projectTeam,
  section,
  sql,
  task,
  taskAssignee,
  taskCollaborator,
  taskLabel,
  teamMember,
  user,
  type Database,
} from "@devidian/db";
import { PROJECT_COLORS, type FileTask } from "@devidian/shared";
import { inBatches } from "../project-templates/in-batches.js";
import { endPosition } from "../tasks/task-numbering.js";
import type { Known, Plan, PlannedTask } from "./plan-import.js";

type ExportedTask = Omit<FileTask, "subtasks"> & {
  subtasks: Omit<FileTask, "subtasks" | "section">[];
};

export interface TaskFileRepository {
  known: (projectId: string) => Promise<Known>;
  // The own tasks of the project, finished ones too.
  tasks: (projectId: string) => Promise<ExportedTask[]>;
  add: (projectId: string, plan: Plan, userId: string) => Promise<void>;
}

const lower = (text: string) => text.toLowerCase();

export function createTaskFileRepository(db: Database): TaskFileRepository {
  async function known(projectId: string): Promise<Known> {
    const direct = db
      .select({ id: projectMember.userId })
      .from(projectMember)
      .where(eq(projectMember.projectId, projectId));
    const teams = db
      .select({ id: projectTeam.teamId })
      .from(projectTeam)
      .where(eq(projectTeam.projectId, projectId));
    const throughTeam = db
      .select({ id: teamMember.userId })
      .from(teamMember)
      .where(inArray(teamMember.teamId, teams));
    const person = { id: user.id, email: user.email };
    const [sections, labels, members, others] = await Promise.all([
      db
        .select({ id: section.id, name: section.name })
        .from(section)
        .where(eq(section.projectId, projectId))
        .orderBy(asc(section.position)),
      db
        .select({ id: label.id, name: label.name })
        .from(label)
        .where(eq(label.projectId, projectId)),
      db.select(person).from(user).where(inArray(user.id, direct)),
      db.select(person).from(user).where(inArray(user.id, throughTeam)),
    ]);
    return { sections, labels, people: [...members, ...others] };
  }

  return {
    known,
    tasks: async (projectId) => {
      const rows = await db
        .select({ task, section: section.name })
        .from(task)
        .leftJoin(section, eq(section.id, task.sectionId))
        .where(eq(task.projectId, projectId))
        .orderBy(sql`${section.position} asc nulls first`, asc(task.position));
      const ids = db.select({ id: task.id }).from(task).where(eq(task.projectId, projectId));
      const [assignees, labels] = await Promise.all([
        db
          .select({ taskId: taskAssignee.taskId, email: user.email })
          .from(taskAssignee)
          .innerJoin(user, eq(user.id, taskAssignee.userId))
          .where(inArray(taskAssignee.taskId, ids))
          .orderBy(asc(taskAssignee.createdAt)),
        db
          .select({ taskId: taskLabel.taskId, name: label.name })
          .from(taskLabel)
          .innerJoin(label, eq(label.id, taskLabel.labelId))
          .where(inArray(taskLabel.taskId, ids))
          .orderBy(asc(label.name)),
      ]);
      const own = rows.map((row) => ({
        id: row.task.id,
        parentId: row.task.parentId,
        section: row.section,
        shown: {
          title: row.task.title,
          description: row.task.description,
          assignees: assignees.filter((one) => one.taskId === row.task.id).map((one) => one.email),
          labels: labels.filter((one) => one.taskId === row.task.id).map((one) => one.name),
          startDate: row.task.startDate,
          startTime: row.task.startTime,
          dueDate: row.task.dueDate,
          dueTime: row.task.dueTime,
          type: row.task.type,
          priority: row.task.priority,
          estimate: row.task.estimate,
          completed: row.task.completedAt !== null,
        },
      }));
      return own
        .filter(({ parentId }) => parentId === null)
        .map(({ id, section: name, shown }) => ({
          ...shown,
          section: name,
          subtasks: own.filter(({ parentId }) => parentId === id).map((one) => one.shown),
        }));
    },
    add: async (projectId, plan, userId) => {
      const { sections, labels } = await known(projectId);
      await db.transaction(async (tx) => {
        const [last] = await tx
          .select({ position: sql<number>`coalesce(max(${section.position}), 0)` })
          .from(section)
          .where(eq(section.projectId, projectId));
        const newSections = plan.sections.map((name, index) => ({
          id: crypto.randomUUID(),
          projectId,
          name,
          position: (last?.position ?? 0) + index + 1,
        }));
        await inBatches(newSections, (rows) => tx.insert(section).values(rows));
        const newLabels = plan.labels.map((name, index) => ({
          id: crypto.randomUUID(),
          projectId,
          name,
          color: PROJECT_COLORS[index % PROJECT_COLORS.length] ?? "#7c5cff",
        }));
        await inBatches(newLabels, (rows) => tx.insert(label).values(rows));
        const idsOf = (items: { id: string; name: string }[]) =>
          new Map(items.map(({ id, name }) => [lower(name), id]));
        const sectionIds = idsOf([...sections, ...newSections]);
        const labelIds = idsOf([...labels, ...newLabels]);

        const total = plan.tasks + plan.subtasks;
        const [counter] = await tx
          .update(project)
          .set({ taskCounter: sql`${project.taskCounter} + ${total}` })
          .where(eq(project.id, projectId))
          .returning({ end: project.taskCounter });
        let number = (counter?.end ?? total) - total;
        let position = (await endPosition(tx, projectId)) - 1;
        const now = new Date();
        const added: { id: string; from: PlannedTask }[] = [];

        function rowOf(from: PlannedTask, parentId: string | null) {
          const id: string = crypto.randomUUID();
          number += 1;
          position += 1;
          added.push({ id, from });
          let completedAt: Date | null = null;
          if (from.completed) {
            completedAt = now;
          }
          return {
            id,
            projectId,
            number,
            position,
            parentId,
            sectionId: sectionIds.get(lower(from.section ?? "")) ?? null,
            title: from.title,
            description: from.description,
            startDate: from.startDate,
            startTime: from.startTime,
            dueDate: from.dueDate,
            dueTime: from.dueTime,
            type: from.type,
            priority: from.priority,
            estimate: from.estimate,
            completedAt,
            createdById: userId,
          };
        }

        const rows = plan.planned.map((one) => rowOf(one, null));
        const below = plan.planned.flatMap((one, index) =>
          one.subtasks.map((subtask) => rowOf(subtask, rows[index]?.id ?? null)),
        );
        await inBatches(rows, (batch) => tx.insert(task).values(batch));
        await inBatches(below, (batch) => tx.insert(task).values(batch));
        const assigned = added.flatMap(({ id, from }) =>
          from.assigneeIds.map((personId) => ({ taskId: id, userId: personId })),
        );
        const labelled = added.flatMap(({ id, from }) => {
          const ids = new Set(from.labels.map((name) => labelIds.get(lower(name)) ?? ""));
          return [...ids].map((labelId) => ({ taskId: id, labelId }));
        });
        await inBatches(assigned, (batch) => tx.insert(taskAssignee).values(batch));
        await inBatches(assigned, (batch) =>
          tx.insert(taskCollaborator).values(batch.map((row) => ({ ...row, grantsAccess: false }))),
        );
        await inBatches(labelled, (batch) => tx.insert(taskLabel).values(batch));
      });
    },
  };
}
