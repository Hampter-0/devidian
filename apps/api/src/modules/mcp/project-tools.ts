import { projectSchema, searchResultsSchema, taskRef } from "@devidian/shared";
import { z } from "zod";
import { leaveOutEmpty } from "./leave-out-empty.js";
import { projectDetails, projectUrl } from "./project-details.js";
import type { ToolParts } from "./tool-parts.js";
import { noteLink } from "./vault-ref.js";

export const projectInput = z.string().min(1).describe("The key of the project, such as DEV");

function stateOf(completed: boolean) {
  if (completed) {
    return "completed";
  }
  return "open";
}

export function addProjectTools({ tools, api, appUrl }: ToolParts) {
  tools.add(
    "list_projects",
    {
      title: "List projects",
      description: "The projects you can see, with the key other tools ask for.",
      input: z.strictObject({
        archived: z.boolean().default(false).describe("Those that were archived instead"),
      }),
    },
    async ({ archived }) => {
      const url = `/api/projects?archived=${String(archived)}`;
      const projects = await api.get(z.array(projectSchema), url);
      return projects.map(({ key, name }) => ({ key, name, url: `${appUrl}/projects/${key}` }));
    },
  );

  tools.add(
    "get_project",
    {
      title: "Open a project",
      description:
        "The sections, sprints, labels, custom fields and people of a project: the names you can use for its tasks.",
      input: z.strictObject({ project: projectInput }),
    },
    async ({ project }) => {
      const { key, name } = await api.get(projectSchema, projectUrl(project));
      const details = await projectDetails(api, key);
      return {
        key,
        name,
        url: `${appUrl}/projects/${key}`,
        sections: details.sections.map((section) => section.name),
        sprints: details.sprints.map((sprint) =>
          leaveOutEmpty({
            name: sprint.name,
            state: sprint.state,
            goal: sprint.goal,
            startDate: sprint.startDate,
            endDate: sprint.endDate,
          }),
        ),
        labels: details.labels.map((label) => label.name),
        fields: details.fields.map((field) =>
          leaveOutEmpty({
            name: field.name,
            type: field.type,
            description: field.description,
            options: field.options.map((option) => option.name),
          }),
        ),
        people: details.people.map((person) => person.name),
      };
    },
  );

  tools.add(
    "search",
    {
      title: "Search",
      description:
        "Finds tasks, notes and files by their words, in everything you can see. Each result has all of the words.",
      input: z.strictObject({ query: z.string().trim().min(1).max(200) }),
    },
    async ({ query }) => {
      const found = await api.get(
        searchResultsSchema,
        `/api/search?q=${encodeURIComponent(query)}`,
      );
      const taskOf = ({ projectKey, number, title }: (typeof found.tasks)[number]) => ({
        task: taskRef(projectKey, number),
        title,
      });
      return {
        tasks: found.tasks.map((task) =>
          leaveOutEmpty({
            ...taskOf(task),
            url: `${appUrl}/tasks/${taskRef(task.projectKey, task.number)}`,
            state: stateOf(task.completed),
            excerpt: task.excerpt,
          }),
        ),
        notes: found.notes.map(({ id, vaultId, title, home, excerpt }) =>
          leaveOutEmpty({
            note: id,
            vault: vaultId,
            title,
            in: home.name,
            url: noteLink(appUrl, vaultId, id),
            excerpt,
          }),
        ),
        files: found.files.map(({ name, task, note }) =>
          leaveOutEmpty({
            name,
            task: task && taskRef(task.projectKey, task.number),
            note: note?.id,
            vault: note?.vaultId,
          }),
        ),
      };
    },
  );
}
