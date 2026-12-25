import {
  fileSubtaskSchema,
  fileTaskSchema,
  taskFileSchema,
  type FileSubtask,
  type FileTask,
  type TaskImport,
} from "@devidian/shared";
import type { z } from "zod";

export interface Known {
  sections: { id: string; name: string }[];
  labels: { id: string; name: string }[];
  // Who can see the project.
  people: { id: string; email: string }[];
}

export interface PlannedTask extends Omit<FileSubtask, "assignees"> {
  assigneeIds: string[];
  section: string | null;
  subtasks: PlannedTask[];
}

export interface Plan extends TaskImport {
  planned: PlannedTask[];
}

const lower = (text: string) => text.toLowerCase();

function nameOf(value: unknown, place: string) {
  const title = (value as { title?: unknown } | null)?.title;
  if (typeof title === "string" && title.trim() !== "") {
    return title.trim().slice(0, 100);
  }
  return place;
}

function reasonOf(error: z.ZodError) {
  const [issue] = error.issues;
  const field = issue?.path.join(".") ?? "";
  return [field, issue?.message].filter(Boolean).join(": ");
}

// Looks at a file without changing anything. Gives what is wrong with the file as a whole as text.
export function planImport(file: unknown, known: Known): Plan | string {
  const parsed = taskFileSchema.safeParse(file);
  if (!parsed.success) {
    return reasonOf(parsed.error);
  }
  const sections = new Map(known.sections.map(({ name }) => [lower(name), name]));
  const labels = new Map(known.labels.map(({ name }) => [lower(name), name]));
  const people = new Map(known.people.map(({ email, id }) => [lower(email), id]));
  const plan: Plan = {
    tasks: 0,
    subtasks: 0,
    sections: [],
    labels: [],
    skipped: [],
    planned: [],
  };

  function sectionNamed(name: string) {
    if (!sections.has(lower(name))) {
      sections.set(lower(name), name);
      plan.sections.push(name);
    }
  }

  function planOne(task: FileSubtask, section: string | null, subtasks: PlannedTask[]) {
    for (const name of task.labels) {
      if (!labels.has(lower(name))) {
        labels.set(lower(name), name);
        plan.labels.push(name);
      }
    }
    const assigneeIds = task.assignees.flatMap((email) => {
      const id = people.get(email);
      if (!id) {
        plan.skipped.push({ task: task.title, reason: `nobody in this project has ${email}` });
        return [];
      }
      return [id];
    });
    const { assignees: _assignees, ...others } = task;
    return { ...others, assigneeIds: [...new Set(assigneeIds)], section, subtasks };
  }

  function planSubtasks({ title, subtasks }: FileTask) {
    return subtasks.flatMap((value, index) => {
      const subtask = fileSubtaskSchema.safeParse(value);
      if (!subtask.success) {
        const name = `${title} › ${nameOf(value, `subtask ${String(index + 1)}`)}`;
        plan.skipped.push({ task: name, reason: reasonOf(subtask.error) });
        return [];
      }
      plan.subtasks += 1;
      return [planOne(subtask.data, null, [])];
    });
  }

  parsed.data.sections.forEach(sectionNamed);
  parsed.data.tasks.forEach((value, index) => {
    const task = fileTaskSchema.safeParse(value);
    if (!task.success) {
      const name = nameOf(value, `Task ${String(index + 1)}`);
      plan.skipped.push({ task: name, reason: reasonOf(task.error) });
      return;
    }
    const { section, subtasks: _subtasks, ...own } = task.data;
    if (section) {
      sectionNamed(section);
    }
    plan.tasks += 1;
    plan.planned.push(planOne(own, section, planSubtasks(task.data)));
  });
  return plan;
}
