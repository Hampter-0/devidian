import {
  hasWords,
  searchWords,
  taskRef,
  type FoundNote,
  type Project,
  type SearchResults,
  type TaskLink,
} from "@devidian/shared";
import type { ReactNode } from "react";
import type { ViewerFile } from "../../components/ui/files/viewer-file.js";

export const TABS = ["all", "projects", "tasks", "notes", "files"] as const;
export type SearchTab = (typeof TABS)[number];

type Target = { href: string } | { file: ViewerFile } | { tab: SearchTab } | { run: () => void };

export interface SearchItem {
  id: string;
  kind: "project" | "task" | "note" | "file" | "page" | "action";
  label: string;
  target: Target;
  // The number of a task, such as DEV-12.
  reference?: string;
  // Where it is.
  detail?: string;
  excerpt?: string;
  // Of a project.
  color?: string;
  // Of a page or action.
  icon?: ReactNode;
  // Other words to find a page or action by. Without them it fits whatever is typed.
  keywords?: string;
  done?: boolean;
}

export interface SearchGroup {
  title: string;
  items: SearchItem[];
}

export interface Viewer {
  userId: string;
  workspaceName: string;
}

interface SearchInput {
  query: string;
  tab: SearchTab;
  results: SearchResults | undefined;
  loading: boolean;
  projects: Pick<Project, "key" | "name" | "color">[];
  pages: SearchItem[];
  // Things to do, which can use what is typed.
  actions: (query: string) => SearchItem[];
  recent: SearchItem[];
  viewer: Viewer;
}

const SHOWN = 5;
// The main pages come first; the others are there for who types their name.
const PAGES_AT_FIRST = 4;

export function noteLink({ id, vaultId }: { id: string; vaultId: string }) {
  return `/vault/shared/${vaultId}?note=${id}`;
}

// The key of a task without a project means nothing to people.
function shownRef({ projectName, projectKey, number }: TaskLink) {
  if (projectName === "") {
    return `#${String(number)}`;
  }
  return taskRef(projectKey, number);
}

export function vaultName({ home }: FoundNote, { userId, workspaceName }: Viewer) {
  if (home.kind === "company") {
    return workspaceName;
  }
  if (home.kind !== "own") {
    return home.name;
  }
  if (home.id === userId) {
    return "My vault";
  }
  return `Shared by ${home.name}`;
}

function projectItem(project: SearchInput["projects"][number], detail: string): SearchItem {
  const { key, name, color } = project;
  return {
    id: `project-${key}`,
    kind: "project",
    label: name,
    color,
    detail,
    target: { href: `/projects/${key}` },
  };
}

function foundItems(results: SearchResults, viewer: Viewer) {
  return {
    tasks: results.tasks.map((task): SearchItem => ({
      id: `task-${task.id}`,
      kind: "task",
      label: task.title,
      reference: shownRef(task),
      detail: task.projectName || "My tasks",
      excerpt: task.excerpt,
      done: task.completed,
      target: { href: `/tasks/${taskRef(task.projectKey, task.number)}` },
    })),
    notes: results.notes.map((note): SearchItem => ({
      id: `note-${note.id}`,
      kind: "note",
      label: note.title,
      detail: vaultName(note, viewer),
      excerpt: note.excerpt,
      target: { href: noteLink(note) },
    })),
    files: results.files.map(({ id, name, size, createdAt, task, note }): SearchItem => ({
      id: `file-${id}`,
      kind: "file",
      label: name,
      detail: task?.title ?? note?.title,
      target: { file: { id, name, size, createdAt } },
    })),
  };
}

const TAB_OF: Partial<Record<SearchItem["kind"], SearchTab>> = {
  project: "projects",
  task: "tasks",
  note: "notes",
};

// A few of each, with a way to see the rest.
function shortened(tab: SearchTab, title: string, items: SearchItem[]): SearchGroup {
  if (items.length <= SHOWN) {
    return { title, items };
  }
  const more: SearchItem = {
    id: `more-${tab}`,
    kind: "action",
    label: `Show more ${tab}`,
    target: { tab },
  };
  return { title, items: [...items.slice(0, SHOWN), more] };
}

function beforeTyping({ tab, recent, pages, projects, actions }: SearchInput): SearchGroup[] {
  const opened = {
    title: "Recent",
    items: recent.filter(({ kind }) => tab === "all" || TAB_OF[kind] === tab),
  };
  if (tab === "all") {
    return [
      opened,
      { title: "Go to", items: pages.slice(0, PAGES_AT_FIRST) },
      { title: "Actions", items: actions("") },
    ];
  }
  if (tab !== "projects") {
    return [opened];
  }
  return [
    opened,
    { title: "Projects", items: projects.map((project) => projectItem(project, project.key)) },
  ];
}

function whileTyping(input: SearchInput): SearchGroup[] {
  const { query, tab, results, loading, projects, pages, actions, viewer } = input;
  const words = searchWords(query);
  const found = results && foundItems(results, viewer);
  const items: Record<Exclude<SearchTab, "all">, SearchItem[]> = {
    projects: [
      ...projects
        .filter(({ key, name }) => hasWords(`${key} ${name}`, words))
        .map((project) => projectItem(project, project.key)),
      ...(results?.archivedProjects ?? []).map((project) => projectItem(project, "Archived")),
    ],
    tasks: found?.tasks ?? [],
    notes: found?.notes ?? [],
    files: found?.files ?? [],
  };
  if (tab !== "all") {
    return [{ title: "", items: items[tab] }];
  }
  const matching = ({ label, keywords }: SearchItem) =>
    keywords !== undefined && hasWords(`${label} ${keywords}`, words);
  // Until everything is found, Enter would make something new instead of opening what is there.
  let things: SearchItem[] = [];
  if (!loading) {
    const all = actions(query.trim());
    // What is named goes before what would use the words as a name.
    things = [...all.filter(matching), ...all.filter(({ keywords }) => keywords === undefined)];
  }
  return [
    shortened("projects", "Projects", items.projects),
    { title: "Go to", items: pages.filter(matching) },
    shortened("tasks", "Tasks", items.tasks),
    shortened("notes", "Notes", items.notes),
    shortened("files", "Files", items.files),
    { title: "Actions", items: things },
  ];
}

export function groupsFor(input: SearchInput) {
  let groups = beforeTyping(input);
  if (input.query.trim() !== "") {
    groups = whileTyping(input);
  }
  return groups.filter(({ items }) => items.length > 0);
}
