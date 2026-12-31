import type { Member, Person, Poker, Project } from "@devidian/shared";
import { fieldValueResponse, projectFieldsResponse, type FakeFieldsState } from "./fake-fields.js";
import { labelsResponse } from "./fake-labels.js";
import { meetingsResponse, type FakePlanningState } from "./fake-planning.js";
import { pokerResponse } from "./fake-poker.js";
import { sectionsResponse } from "./fake-sections.js";
import { sprintsResponse } from "./fake-sprints.js";
import { stickiesResponse, type FakeStickiesState } from "./fake-stickies.js";
import { fakeTask, tasksResponse } from "./fake-tasks.js";

export interface FakeProjectsState extends FakeFieldsState, FakePlanningState, FakeStickiesState {
  poker: Poker;
  projects: Project[];
  members: Member[];
}

function assignees(state: FakeProjectsState, project: Project): Person[] {
  return state.members
    .filter((member) => project.memberIds.includes(member.id))
    .map(({ id, name, image }) => ({ id, name, image }));
}

function partsResponse(state: FakeProjectsState) {
  const open = state.projects.filter((project) => !project.archived);
  const parts = open.map((project) => [
    project.key,
    {
      labels: state.labels.filter(({ projectKey }) => projectKey === project.key),
      peopleIds: assignees(state, project).map(({ id }) => id),
      fields: state.fields.filter(({ projectKeys }) => projectKeys.includes(project.key)),
    },
  ]);
  const people = open.flatMap((project) => assignees(state, project));
  return Response.json({ people, projects: Object.fromEntries(parts) as unknown });
}

interface ProjectBody {
  name?: string;
  key?: string;
  color?: string;
  archived?: boolean;
  cardImages?: boolean;
  memberIds?: string[];
  teamIds?: string[];
}

export function fakeProject(name: string, key: string, changes: Partial<Project> = {}): Project {
  return {
    id: crypto.randomUUID(),
    key,
    name,
    color: "#7c5cff",
    memberIds: [],
    teamIds: [],
    isPrivate: false,
    pinned: false,
    archived: false,
    cardImages: false,
    createdById: null,
    ...changes,
  };
}

function create(state: FakeProjectsState, userId: string, body: ProjectBody) {
  const key = body.key ?? "";
  if (state.projects.some((p) => p.key === key)) {
    return Response.json({ message: "Key taken" }, { status: 409 });
  }
  const memberIds = [userId, ...(body.memberIds ?? [])];
  const teamIds = body.teamIds ?? [];
  const project = fakeProject(body.name ?? "", key, {
    color: body.color,
    memberIds,
    teamIds,
    isPrivate: memberIds.length === 1 && teamIds.length === 0,
    createdById: userId,
  });
  state.projects.push(project);
  return Response.json(project, { status: 201 });
}

function change(project: Project, action: string | undefined, method: string, body: ProjectBody) {
  if (action === "pin") {
    project.pinned = method === "PUT";
    return Response.json(project);
  }
  if (action === "access") {
    Object.assign(project, { memberIds: body.memberIds, teamIds: body.teamIds });
    return Response.json(project);
  }
  Object.assign(project, body);
  return Response.json(project);
}

export function projectsResponse(
  state: FakeProjectsState,
  userId: string,
  url: string,
  method: string,
  body: unknown,
) {
  if (url === "/api/project-parts") {
    return partsResponse(state);
  }
  if (!url.startsWith("/api/projects")) {
    return undefined;
  }
  const [path = "", query = ""] = url.split("?");
  if (path === "/api/projects" && method === "POST") {
    return create(state, userId, body as ProjectBody);
  }
  if (path === "/api/projects") {
    const archived = query.includes("archived=true");
    return Response.json(state.projects.filter((p) => p.archived === archived));
  }
  const [, , , key, action, number, sub, fieldId] = path.split("/");
  const project = state.projects.find((p) => p.key === key);
  if (!project) {
    return Response.json({ message: "Project not found" }, { status: 404 });
  }
  if (action === "poker") {
    return pokerResponse(state.poker, url, body);
  }
  if (action === "task-file") {
    const { file, dryRun } = body as { file: { tasks?: { title: string }[] }; dryRun: boolean };
    if (!file.tasks) {
      return Response.json({ message: "tasks: Required" }, { status: 400 });
    }
    if (!dryRun) {
      state.tasks.push(
        ...file.tasks.map(({ title }, index) => fakeTask(project.key, 100 + index, title)),
      );
    }
    const skipped = [{ task: "Bad date", reason: "dueDate: Invalid" }];
    const counts = { tasks: file.tasks.length, subtasks: 0 };
    return Response.json({ ...counts, sections: ["To do"], labels: [], skipped });
  }
  if (action === "duplicate") {
    return create(state, userId, body as ProjectBody);
  }
  if (method === "DELETE" && action === undefined) {
    state.projects = state.projects.filter((p) => p !== project);
    return new Response(null, { status: 204 });
  }
  const people = assignees(state, project);
  if (action === "assignees") {
    return Response.json(people);
  }
  if (action === "meetings") {
    return meetingsResponse(state, people, url, method, body);
  }
  if (action === "stickies") {
    return stickiesResponse(state, project.key, url, method, body);
  }
  if (action === "sections") {
    return sectionsResponse(state, project.key, number, method, body);
  }
  if (action === "sprints") {
    return sprintsResponse(state, project.key, { id: number, action: sub, method, body });
  }
  if (action === "labels") {
    return labelsResponse(state, project.key, number, method, body);
  }
  if (action === "fields") {
    return projectFieldsResponse(state, project.key, number, method, body);
  }
  if (action === "tasks" && sub === "fields") {
    return fieldValueResponse(state, project.key, Number(number), fieldId ?? "", body);
  }
  if (action === "tasks") {
    return tasksResponse(state, { projectKey: project.key, number, query, method, body, people });
  }
  if (method === "GET") {
    return Response.json(project);
  }
  return change(project, action, method, body as ProjectBody);
}
