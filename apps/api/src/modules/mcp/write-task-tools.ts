import { mentionedIds, myTasksSchema, taskSchema, type Task } from "@devidian/shared";
import { z } from "zod";
import { fieldInput, fieldValueFrom } from "./field-input.js";
import { findByName } from "./find-by-name.js";
import { detailsOrNone, projectDetails, projectUrl } from "./project-details.js";
import { projectInput } from "./project-tools.js";
import { changesFrom, taskInput } from "./task-changes.js";
import { openTask, taskUrl } from "./task-ref.js";
import { shortTask } from "./task-view.js";
import type { ToolParts } from "./tool-parts.js";

const task = z.string().describe("Such as DEV-42, or a link to it");
const title = z.string().trim().min(1);

export function addWriteTaskTools(parts: ToolParts) {
  const { tools, api, me, appUrl } = parts;

  async function personalKey() {
    return (await api.get(myTasksSchema, "/api/my-tasks?filter=incomplete")).personalKey;
  }

  const show = async (saved: Task) =>
    shortTask(saved, appUrl, await detailsOrNone(api, saved.projectKey));

  tools.add(
    "create_task",
    {
      title: "Make a task",
      description: "Makes a task in a project, or one for yourself that nobody else sees.",
      writes: "adds",
      input: z.strictObject({
        project: projectInput.optional().describe("Its key; leave it out for a task of your own"),
        title,
        ...taskInput,
      }),
    },
    async ({ project, title: name, ...input }) => {
      const key = project ?? (await personalKey());
      const details = await projectDetails(api, key);
      const { sectionId, sprintId, parentId, ...rest } = await changesFrom(input, details, parts);
      const made = await api.send(taskSchema, "POST", `${projectUrl(key)}/tasks`, {
        title: name,
        sectionId,
        sprintId: sprintId ?? undefined,
        parentId: parentId ?? undefined,
      });
      if (Object.keys(rest).length === 0) {
        return show(made);
      }
      const url = `${projectUrl(made.projectKey)}/tasks/${String(made.number)}`;
      return show(await api.send(taskSchema, "PATCH", url, rest));
    },
  );

  tools.add(
    "update_task",
    {
      title: "Change a task",
      description: "Changes a task, or completes or reopens it. What you leave out stays the same.",
      writes: "overwrites",
      input: z.strictObject({
        task,
        title: title.optional(),
        completed: z.boolean().optional(),
        ...taskInput,
      }),
    },
    async ({ task: ref, ...input }) => {
      const { projectKey } = (await openTask(api, ref)).task;
      const details = await detailsOrNone(api, projectKey);
      const changes = await changesFrom(input, details, parts);
      return show(await api.send(taskSchema, "PATCH", taskUrl(ref), changes));
    },
  );

  tools.add(
    "set_task_field",
    {
      title: "Fill in a custom field",
      description: "Sets a custom field of a task. get_project shows which fields there are.",
      writes: "overwrites",
      input: z.strictObject({ task, field: z.string().describe("Its name"), value: fieldInput }),
    },
    async ({ task: ref, field: name, value }) => {
      const found = (await openTask(api, ref)).task;
      const keys = found.projects.map(({ key }) => key);
      const all = await Promise.all(keys.map((key) => projectDetails(api, key)));
      const details = await detailsOrNone(api, found.projectKey);
      const fields = new Map(all.flatMap((one) => one.fields).map((field) => [field.id, field]));
      const field = findByName([...fields.values()], name, "field");
      const url = `${taskUrl(ref)}/fields/${field.id}`;
      await api.send(taskSchema, "PUT", url, { value: fieldValueFrom(field, value, details, me) });
      return { saved: true };
    },
  );

  tools.add(
    "comment_on_task",
    {
      title: "Comment on a task",
      description: "Adds a comment. Write @ and someone's full name to let them know.",
      writes: "adds",
      input: z.strictObject({ task, text: z.string().trim().min(1).describe("Markdown") }),
    },
    async ({ task: ref, text }) => {
      const { id, projectKey } = (await openTask(api, ref)).task;
      const { people } = await detailsOrNone(api, projectKey);
      await api.send(z.unknown(), "POST", `/api/tasks/${id}/comments`, {
        text,
        mentionIds: mentionedIds(text, people),
      });
      return { added: true };
    },
  );
}
