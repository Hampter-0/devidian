import { linksTo, renameLinks, type Folder, type Note } from "@devidian/shared";

export type FakeNote = Omit<Note, "updatedAt" | "updatedBy">;

// The notes of every vault; they all answer with the same ones.
export interface FakeVaultState {
  folders: Folder[];
  notes: FakeNote[];
}

export function fakeNote(title: string, content = "", folderId: string | null = null): FakeNote {
  return { id: crypto.randomUUID(), title, content, folderId, version: 1 };
}

export function fakeFolder(name: string, parentId: string | null = null): Folder {
  return { id: crypto.randomUUID(), name, parentId };
}

function shown(note: FakeNote): Note {
  return { ...note, updatedAt: new Date().toISOString(), updatedBy: null };
}

function matching(notes: FakeNote[]) {
  return notes.map(({ id, title, content }) => ({ id, title, excerpt: content }));
}

const notFound = () => Response.json({ message: "Not found" }, { status: 404 });
const gone = () => new Response(null, { status: 204 });

function taken(state: FakeVaultState, title: string | undefined, id?: string) {
  return state.notes.some(
    (note) => note.id !== id && note.title.toLowerCase() === title?.toLowerCase(),
  );
}

function folderResponse(
  state: FakeVaultState,
  id: string | undefined,
  method: string,
  body: unknown,
) {
  if (method === "POST") {
    const { name, parentId } = body as Folder;
    const folder = fakeFolder(name, parentId);
    state.folders.push(folder);
    return Response.json(folder, { status: 201 });
  }
  const folder = state.folders.find((item) => item.id === id);
  if (!folder) {
    return notFound();
  }
  if (method === "DELETE") {
    state.folders = state.folders.filter((item) => item !== folder);
    state.notes = state.notes.filter((note) => note.folderId !== id);
    return gone();
  }
  return Response.json(Object.assign(folder, body));
}

function update(state: FakeVaultState, note: FakeNote, changes: Partial<FakeNote>) {
  const { title } = changes;
  if (taken(state, title, note.id)) {
    return Response.json({ message: "There is already a note with this name" }, { status: 409 });
  }
  for (const other of state.notes) {
    const content = renameLinks(other.content, note.title, title ?? note.title);
    if (content !== other.content) {
      Object.assign(other, { content, version: other.version + 1 });
    }
  }
  Object.assign(note, changes);
  return Response.json(shown(note));
}

function save(note: FakeNote, { content, version }: FakeNote) {
  if (version !== note.version) {
    return Response.json({ message: "Changed" }, { status: 409 });
  }
  Object.assign(note, { content, version: version + 1 });
  return Response.json(shown(note));
}

function add(state: FakeVaultState, note: FakeNote) {
  state.notes.push(note);
  return Response.json(shown(note), { status: 201 });
}

function noteResponse(
  state: FakeVaultState,
  [id, action]: (string | undefined)[],
  method: string,
  body: unknown,
) {
  if (id === undefined) {
    const { title = "Untitled", folderId } = body as Partial<FakeNote>;
    return add(state, fakeNote(title, "", folderId));
  }
  const note = state.notes.find((item) => item.id === id);
  if (!note) {
    return notFound();
  }
  if (action === "content") {
    return save(note, body as FakeNote);
  }
  if (action === "duplicate") {
    return add(state, fakeNote(`${note.title} copy`, note.content, note.folderId));
  }
  if (method === "PATCH") {
    return update(state, note, body as Partial<FakeNote>);
  }
  if (method === "DELETE") {
    state.notes = state.notes.filter((item) => item !== note);
    return gone();
  }
  const linking = state.notes.filter(
    (other) => other !== note && linksTo(other.content, note.title),
  );
  return Response.json({ ...shown(note), backlinks: matching(linking) });
}

export function vaultResponse(state: FakeVaultState, url: string, method: string, body: unknown) {
  const [, rest] = /^\/api\/(?:company\/|(?:projects|teams)\/[\w-]+\/)?vault(.*)$/.exec(url) ?? [];
  if (rest === undefined) {
    return undefined;
  }
  const [path = "", query = ""] = rest.split("?");
  const [, kind, ...more] = path.split("/");
  if (kind === "search") {
    const words = new URLSearchParams(query).get("q")?.toLowerCase() ?? "";
    const found = state.notes.filter(({ title, content }) =>
      `${title} ${content}`.toLowerCase().includes(words),
    );
    return Response.json(matching(found));
  }
  if (kind === "folders") {
    return folderResponse(state, more[0], method, body);
  }
  if (kind === "notes") {
    return noteResponse(state, more, method, body);
  }
  return Response.json({ folders: state.folders, notes: state.notes });
}
