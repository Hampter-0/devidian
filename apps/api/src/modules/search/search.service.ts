import {
  hasWords,
  searchWords,
  type FoundFile,
  type FoundNote,
  type FoundTask,
  type SearchResults,
  type SessionUser,
  type VaultHome,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import { excerptAround } from "../vault/excerpt.js";
import type { HomesRepository } from "../vault/homes.repository.js";
import type { SharesRepository } from "../vault/shares.repository.js";
import type { FindVault } from "../vault/vault-home.js";
import { fullRoom } from "../vault/vault-room.js";
import type { Page } from "./matching.js";
import type { NoteMatch, NoteSearchRepository } from "./note-search.repository.js";
import type { TaskMatch, TaskSearchRepository } from "./task-search.repository.js";

export interface SearchService {
  // Everything this person can open that has all of the words.
  search: (actor: Pick<SessionUser, "id">, query: string) => Promise<SearchResults>;
}

interface SearchParts {
  tasks: TaskSearchRepository;
  notes: NoteSearchRepository;
  projects: Pick<ProjectsRepository, "listVisible">;
  access: Pick<TaskAccessRepository, "visible">;
  shares: Pick<SharesRepository, "vaultsFor">;
  homes: Pick<HomesRepository, "find">;
  vaultOf: FindVault;
}

const SHOWN = 20;
const PAGE = 100;

// What isn't for this person is left out after it is found, so it goes on until there is enough.
async function collect<Row extends { id: string }>(
  read: (page: Page) => Promise<Row[]>,
  keep: (rows: Row[]) => Row[] | Promise<Row[]>,
) {
  const found = new Map<string, Row>();
  let rows: Row[];
  let offset = 0;
  do {
    rows = await read({ limit: PAGE, offset });
    for (const row of await keep(rows)) {
      found.set(row.id, found.get(row.id) ?? row);
    }
    offset += PAGE;
  } while (rows.length === PAGE && found.size < SHOWN);
  return [...found.values()].slice(0, SHOWN);
}

// Where the words are when the title doesn't have all of them.
function excerptOf(title: string, texts: string[], words: string[]) {
  const missing = words.filter((word) => !hasWords(title, [word]));
  for (const word of missing) {
    const text = texts.find((candidate) => hasWords(candidate, [word]));
    if (text) {
      return excerptAround(text, word);
    }
  }
  return "";
}

const toTask =
  (words: string[]) =>
  ({ link, description, comment }: TaskMatch): FoundTask => ({
    ...link,
    excerpt: excerptOf(link.title, [description, comment ?? ""], words),
  });

export function createSearchService(parts: SearchParts): SearchService {
  const { tasks, notes, projects, access, shares, homes, vaultOf } = parts;

  async function visibleTasks<Row extends { taskId: string }>(userId: string, rows: Row[]) {
    const visible = await access.visible(
      userId,
      rows.map(({ taskId }) => taskId),
    );
    return rows.filter(({ taskId }) => visible.has(taskId));
  }

  async function roomsOf(actor: Pick<SessionUser, "id">) {
    const [own, shared] = await Promise.all([notes.vaultsOf(actor.id), shares.vaultsFor(actor.id)]);
    const others = await Promise.all(
      shared
        .filter((id) => !own.includes(id))
        .map((id) => vaultOf({ actor, place: { kind: "vault", id } })),
    );
    const rooms = [...own.map(fullRoom), ...others.flatMap((room) => room ?? [])];
    return new Map(rooms.map((room) => [room.vaultId, room]));
  }

  async function findTasks(userId: string, words: string[]) {
    const found = await collect(
      async (page) =>
        (await tasks.tasks(words, page)).map((row) => ({
          ...row,
          id: row.link.id,
          taskId: row.link.id,
        })),
      (rows) => visibleTasks(userId, rows),
    );
    return found.map(toTask(words));
  }

  async function withHomes(found: NoteMatch[], words: string[]): Promise<FoundNote[]> {
    const vaultIds = [...new Set(found.map(({ vaultId }) => vaultId))];
    const known = new Map<string, VaultHome | undefined>(
      await Promise.all(vaultIds.map(async (id) => [id, await homes.find(id)] as const)),
    );
    return found.flatMap(({ id, vaultId, title, content }) => {
      const home = known.get(vaultId);
      if (!home) {
        return [];
      }
      return [{ id, vaultId, title, home, excerpt: excerptOf(title, [content], words) }];
    });
  }

  type Rooms = Awaited<ReturnType<typeof roomsOf>>;

  function findNotes(rooms: Rooms, words: string[]) {
    return collect(
      (page) => notes.notes([...rooms.keys()], words, page),
      (rows) => rows.filter((row) => rooms.get(row.vaultId)?.levelOf(row)),
    );
  }

  async function findFiles(userId: string, rooms: Rooms, words: string[]): Promise<FoundFile[]> {
    const [onTasks, inNotes] = await Promise.all([
      collect(
        async (page) =>
          (await tasks.files(words, page)).map((row) => ({ ...row, taskId: row.link.id })),
        (rows) => visibleTasks(userId, rows),
      ),
      collect(
        (page) => notes.files([...rooms.keys()], words, page),
        (rows) => rows.filter((row) => rooms.get(row.note.vaultId)?.levelOf(row.note)),
      ),
    ]);
    const files = [
      ...onTasks.map(({ link, taskId: _taskId, ...file }) => ({ ...file, task: link, note: null })),
      ...inNotes.map(({ note: { id, vaultId, title }, ...file }) => ({
        ...file,
        task: null,
        note: { id, vaultId, title },
      })),
    ];
    return files
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, SHOWN)
      .map((file) => ({ ...file, createdAt: file.createdAt.toISOString() }));
  }

  return {
    search: async (actor, query) => {
      const words = searchWords(query);
      const rooms = await roomsOf(actor);
      const [archived, foundTasks, foundNotes, files] = await Promise.all([
        projects.listVisible(actor.id, true),
        findTasks(actor.id, words),
        findNotes(rooms, words),
        findFiles(actor.id, rooms, words),
      ]);
      return {
        archivedProjects: archived
          .filter(({ key, name }) => hasWords(`${key} ${name}`, words))
          .slice(0, SHOWN)
          .map(({ key, name, color }) => ({ key, name, color })),
        tasks: foundTasks,
        notes: await withHomes(foundNotes, words),
        files,
      };
    },
  };
}
