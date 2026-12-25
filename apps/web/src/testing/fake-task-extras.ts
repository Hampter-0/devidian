import type {
  DependencyInput,
  DuplicateTaskInput,
  NewCommentInput,
  Person,
  PlaceTaskInput,
  TaskLink,
} from "@devidian/shared";
import {
  addComment,
  commentResponse,
  listStories,
  type FakeStoriesState,
} from "./fake-comments.js";
import { filesOf, removeFile } from "./fake-files.js";
import type { FakeProjectsState } from "./fake-projects.js";
import { stickyOf } from "./fake-stickies.js";
import { fakeTask, nextNumber, PERSONAL_KEY, shownTask, type FakeTask } from "./fake-tasks.js";

type State = FakeProjectsState & FakeStoriesState;

const done = () => new Response(null, { status: 204 });
const missing = () => Response.json({ message: "Task not found" }, { status: 404 });

// The numbers a task had, so it gets the same one back.
const remembered = new WeakMap<FakeTask, Record<string, number>>();

function rehome(state: State, task: FakeTask, projectKey: string) {
  const numbers = { ...remembered.get(task), [task.projectKey]: task.number };
  remembered.set(task, numbers);
  const number = numbers[projectKey] ?? nextNumber(state.tasks, projectKey);
  const subtasks = state.tasks.filter((item) => item.parentId === task.id);
  Object.assign(task, { projectKey, number });
  for (const subtask of subtasks) {
    rehome(state, subtask, projectKey);
  }
}

function addProject(
  state: State,
  me: Person,
  task: FakeTask,
  projectKey: string,
  place: Partial<PlaceTaskInput>,
) {
  const project = state.projects.find((item) => item.key === projectKey);
  if (!project) {
    return missing();
  }
  const linked = task.projects.find((item) => item.key === projectKey);
  if (linked) {
    Object.assign(linked, place);
    return done();
  }
  if (task.projectKey === projectKey) {
    Object.assign(task, place);
    return done();
  }
  if (task.projectKey === PERSONAL_KEY) {
    task.assignees = toggled(task.assignees, me, (a, b) => a.id === b.id, true);
    rehome(state, task, projectKey);
    return done();
  }
  const { key, name, color } = project;
  task.projects = [...task.projects, { key, name, color, sectionId: place.sectionId ?? null }];
  return done();
}

function removeProject(state: State, task: FakeTask, projectKey: string) {
  if (task.projectKey !== projectKey) {
    if (!task.projects.some((item) => item.key === projectKey)) {
      return missing();
    }
    task.projects = task.projects.filter((item) => item.key !== projectKey);
    return done();
  }
  const [next, ...rest] = task.projects;
  rehome(state, task, next?.key ?? PERSONAL_KEY);
  task.projects = rest;
  task.sectionId = next?.sectionId ?? null;
  return done();
}

function toggled<T>(list: T[], item: T, same: (a: T, b: T) => boolean, on: boolean) {
  const rest = list.filter((other) => !same(other, item));
  if (on) {
    return [...rest, item];
  }
  return rest;
}

function linkTo(state: State, task: FakeTask): TaskLink {
  const { id, projectKey, number, title, completed } = task;
  const projectName = state.projects.find((item) => item.key === projectKey)?.name ?? "";
  return { id, projectKey, number, title, completed, projectName };
}

function setDependency(state: State, task: FakeTask, input: DependencyInput, on: boolean) {
  const other = state.tasks.find((item) => item.id === input.otherId);
  if (!other) {
    return missing();
  }
  const same = (a: TaskLink, b: TaskLink) => a.id === b.id;
  const back = { blockedBy: "blocking", blocking: "blockedBy" } as const;
  task[input.kind] = toggled(task[input.kind], linkTo(state, other), same, on);
  const mirror = back[input.kind];
  other[mirror] = toggled(other[mirror], linkTo(state, task), same, on);
  return done();
}

function duplicate(state: State, task: FakeTask, { title, include }: DuplicateTaskInput) {
  const copy = fakeTask(task.projectKey, nextNumber(state.tasks, task.projectKey), title);
  if (include.includes("description")) {
    copy.description = task.description;
  }
  state.tasks.push(copy);
  return Response.json(shownTask(state, copy), { status: 201 });
}

function search(state: State, query: string) {
  const params = new URLSearchParams(query);
  const needle = (params.get("q") ?? "").toLowerCase();
  const found = state.tasks.filter(
    (task) => task.id !== params.get("except") && task.title.toLowerCase().includes(needle),
  );
  return Response.json(found.map((task) => linkTo(state, task)));
}

// Projects, people, links, copies and comments of one task: /api/tasks/:id/... and /api/comments.
export function taskExtrasResponse(
  state: State,
  me: Person,
  url: string,
  method: string,
  body: unknown,
) {
  const [path = "", query = ""] = url.split("?");
  const [, , area, id = "", part, target = ""] = path.split("/");
  if (area === "comments") {
    return commentResponse(state, me, { id, part, method, body });
  }
  if (area === "attachments") {
    return removeFile(state, id);
  }
  if (area !== "tasks") {
    return undefined;
  }
  if (id === "search") {
    return search(state, query);
  }
  const task = state.tasks.find((item) => item.id === id);
  if (!task) {
    return missing();
  }
  if (part === "sticky") {
    return Response.json({ sticky: stickyOf(state, task) });
  }
  const on = method === "PUT";
  const handlers: Record<string, () => Response> = {
    projects: () => {
      if (on) {
        return addProject(state, me, task, target, body ?? {});
      }
      return removeProject(state, task, target);
    },
    like: () => {
      task.likes = toggled(task.likes, me.id, (a, b) => a === b, on);
      return done();
    },
    collaborators: () => {
      const person = state.members.find((member) => member.id === target) ?? me;
      const added = { id: target, name: person.name, image: person.image };
      task.collaborators = toggled(task.collaborators, added, (a, b) => a.id === b.id, on);
      return done();
    },
    dependencies: () => setDependency(state, task, body as DependencyInput, target !== "remove"),
    duplicate: () => duplicate(state, task, body as DuplicateTaskInput),
    merge: () => {
      task.completed = true;
      return done();
    },
    stories: () => Response.json(listStories(state, task.id)),
    attachments: () => Response.json(filesOf(state, task.id)),
    comments: () => addComment(state, task, me, body as NewCommentInput),
  };
  return handlers[part ?? ""]?.() ?? missing();
}
