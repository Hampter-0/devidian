import { hasWords, searchWords, type SearchResults } from "@devidian/shared";
import type { FakeProjectsState } from "./fake-projects.js";
import type { FakeStoriesState } from "./fake-comments.js";
import type { FakeVaultState } from "./fake-vault.js";

type State = FakeProjectsState & FakeStoriesState & FakeVaultState;

function linkOf(state: State, taskId: string | undefined) {
  const task = state.tasks.find(({ id }) => id === taskId);
  if (!task) {
    return null;
  }
  const { id, projectKey, number, title, completedAt } = task;
  const projectName = state.projects.find(({ key }) => key === projectKey)?.name ?? "";
  return { id, projectKey, number, title, projectName, completed: completedAt !== null };
}

function find(state: State, words: string[]): SearchResults {
  const { id: vaultId, home } = state.vaultInfo;
  return {
    archivedProjects: state.projects.filter(
      ({ archived, name }) => archived && hasWords(name, words),
    ),
    tasks: state.tasks
      .filter(({ title, description }) => hasWords(`${title} ${description}`, words))
      .flatMap(({ id }) => linkOf(state, id) ?? [])
      .map((link) => ({ ...link, excerpt: "" })),
    notes: state.notes
      .filter(({ title, content }) => hasWords(`${title} ${content}`, words))
      .map(({ id, title, content }) => ({ id, vaultId, title, home, excerpt: content })),
    files: state.attachments
      .filter(({ name }) => hasWords(name, words))
      .map(({ id, name, size, createdAt }) => ({
        id,
        name,
        size,
        createdAt,
        task: linkOf(state, state.tasks[0]?.id),
        note: null,
      })),
  };
}

export function searchResponse(state: State, url: string) {
  if (!url.startsWith("/api/search?")) {
    return undefined;
  }
  return Response.json(
    find(state, searchWords(new URLSearchParams(url.split("?")[1]).get("q") ?? "")),
  );
}
