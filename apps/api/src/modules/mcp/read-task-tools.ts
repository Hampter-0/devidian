import {
  myTasksSchema,
  storySchema,
  taskFilterSchema,
  taskSchema,
  type Person,
  type Task,
} from "@devidian/shared";
import { z } from "zod";
import { findByName } from "./find-by-name.js";
import {
  detailsOrNone,
  projectDetails,
  projectUrl,
  type ProjectDetails,
} from "./project-details.js";
import { projectInput } from "./project-tools.js";
import { openTask } from "./task-ref.js";
import { shortTask, wholeTask } from "./task-view.js";
import type { ToolParts } from "./tool-parts.js";

const LIST_MAX = 200;

const page = {
  state: z.enum(["open", "completed", "all"]).default("open"),
  limit: z.number().int().min(1).max(LIST_MAX).default(50),
  offset: z.number().int().min(0).default(0).describe("How many to skip, for the next page"),
};

const listInput = z.strictObject({
  project: projectInput,
  assignee: z.string().optional().describe('A name, "me", or "nobody"'),
  section: z.string().optional(),
  sprint: z.string().optional().describe('A name, "current", or "backlog"'),
  label: z.string().optional(),
  dueBefore: z.iso.date().optional().describe("Due on or before this day, such as 2027-01-31"),
  text: z.string().optional().describe("Words in the title or description"),
  ...page,
});
type ListInput = z.infer<typeof listInput>;

export function filterFor(state: ListInput["state"]) {
  if (state === "open") {
    return taskFilterSchema.enum.incomplete;
  }
  return state;
}

function pageOf(tasks: Task[], { limit, offset }: Pick<ListInput, "limit" | "offset">) {
  return { total: tasks.length, shown: tasks.slice(offset, offset + limit) };
}

function assigneeTest(wanted: string, people: Person[], me: Person) {
  if (wanted === "nobody") {
    return ({ assignees }: Task) => assignees.length === 0;
  }
  let who = me;
  if (wanted !== "me") {
    who = findByName(people, wanted, "person");
  }
  return ({ assignees }: Task) => assignees.some(({ id }) => id === who.id);
}

function sprintTest(wanted: string, { sprints }: ProjectDetails) {
  if (wanted === "backlog") {
    return ({ sprint }: Task) => sprint === null;
  }
  if (wanted === "current") {
    return ({ sprint }: Task) => sprint?.state === "active";
  }
  const { id } = findByName(sprints, wanted, "sprint");
  return ({ sprint }: Task) => sprint?.id === id;
}

function testsFor(input: ListInput, details: ProjectDetails, me: Person) {
  const { assignee, section, sprint, label, dueBefore, text } = input;
  const tests: ((task: Task) => boolean)[] = [];
  if (assignee) {
    tests.push(assigneeTest(assignee, details.people, me));
  }
  if (section) {
    const { id } = findByName(details.sections, section, "section");
    tests.push(({ sectionId }) => sectionId === id);
  }
  if (sprint) {
    tests.push(sprintTest(sprint, details));
  }
  if (label) {
    const { id } = findByName(details.labels, label, "label");
    tests.push(({ labels }) => labels.some((one) => one.id === id));
  }
  if (dueBefore) {
    tests.push(({ dueDate }) => dueDate !== null && dueDate <= dueBefore);
  }
  if (text) {
    const words = text.toLowerCase();
    tests.push(({ title, description }) =>
      `${title}\n${description}`.toLowerCase().includes(words),
    );
  }
  return tests;
}

export function addReadTaskTools({ tools, api, me, appUrl }: ToolParts) {
  tools.add(
    "list_tasks",
    {
      title: "List tasks",
      description: "The tasks of a project, open ones unless you ask for others.",
      input: listInput,
    },
    async (input) => {
      const url = `${projectUrl(input.project)}/tasks?filter=${filterFor(input.state)}`;
      const [tasks, details] = await Promise.all([
        api.get(z.array(taskSchema), url),
        projectDetails(api, input.project),
      ]);
      const self = { id: me.id, name: me.name, image: null };
      const tests = testsFor(input, details, self);
      const { total, shown } = pageOf(
        tasks.filter((task) => tests.every((test) => test(task))),
        input,
      );
      return { total, tasks: shown.map((task) => shortTask(task, appUrl, details)) };
    },
  );

  tools.add(
    "my_tasks",
    {
      title: "My tasks",
      description: "What you have to do: your own tasks and those assigned to you in any project.",
      input: z.strictObject(page),
    },
    async (input) => {
      const url = `/api/my-tasks?filter=${filterFor(input.state)}`;
      const { tasks } = await api.get(myTasksSchema, url);
      const { total, shown } = pageOf(tasks, input);
      return { total, tasks: shown.map((task) => shortTask(task, appUrl)) };
    },
  );

  tools.add(
    "get_task",
    {
      title: "Open a task",
      description:
        "Everything about a task: its description, subtasks, custom fields and comments.",
      input: z.strictObject({ task: z.string().describe("Such as DEV-42, or a link to it") }),
    },
    async ({ task: ref }) => {
      const opened = await openTask(api, ref);
      const { id, projectKey } = opened.task;
      const [stories, details] = await Promise.all([
        api.get(z.array(storySchema), `/api/tasks/${id}/stories`),
        detailsOrNone(api, projectKey),
      ]);
      return wholeTask({ ...opened, stories }, appUrl, details);
    },
  );
}
