import {
  fillTemplate,
  linksTo,
  noteLinks,
  renameTagIn,
  tagsOf,
  renameLinks,
  type AddNoteCommentInput,
  type AddSharesInput,
  type Folder,
  type Note,
  type NoteComment,
  type OpenNoteVersion,
  type SaveCanvasInput,
  type Share,
  type SharedVault,
  type TemplateUse,
  type TransferInput,
  type Vault,
  type VaultSettings,
} from "@devidian/shared";

export type FakeNote = Omit<Note, "updatedAt" | "updatedBy">;

// The notes of every vault; they all answer with the same ones.
export interface FakeVaultState {
  folders: Folder[];
  notes: FakeNote[];
  // Whose vault it is and what you may do in it.
  vaultInfo: Omit<Vault, "folders" | "notes" | "properties">;
  shares: Share[];
  comments: NoteComment[];
  // Of every note.
  versions: OpenNoteVersion[];
  sharedVaults: SharedVault[];
}

export function fakeNote(title: string, content = "", folderId: string | null = null): FakeNote {
  return {
    id: crypto.randomUUID(),
    title,
    content,
    folderId,
    properties: [],
    version: 1,
    canvas: null,
    canvasVersion: 1,
    level: "editor",
  };
}

export function fakeFolder(name: string, parentId: string | null = null): Folder {
  return { id: crypto.randomUUID(), name, parentId, level: "editor" };
}

export function fakeComment(text: string, author = "Jane Doe"): NoteComment {
  return {
    id: crypto.randomUUID(),
    author: { id: crypto.randomUUID(), name: author, image: null },
    text,
    createdAt: new Date().toISOString(),
    editedAt: null,
    spot: null,
    replyToId: null,
    resolved: false,
    canEdit: true,
    canDelete: true,
  };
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
  [id, action, versionId]: (string | undefined)[],
  method: string,
  body: unknown,
) {
  if (id === undefined) {
    const input = body as Partial<FakeNote> & { template?: TemplateUse };
    const { title = "Untitled", folderId, template } = input;
    if (taken(state, title)) {
      return Response.json({ message: "There is already a note with this name" }, { status: 409 });
    }
    const made = fakeNote(title, "", folderId);
    const source = state.notes.find((item) => item.id === template?.id);
    if (source && template) {
      Object.assign(made, fillTemplate(source, { ...template, title }));
    }
    return add(state, made);
  }
  const note = state.notes.find((item) => item.id === id);
  if (!note) {
    return notFound();
  }
  if (action === "content") {
    return save(note, body as FakeNote);
  }
  if (action === "canvas") {
    const { canvas, version } = body as SaveCanvasInput;
    if (version !== note.canvasVersion) {
      return Response.json({ message: "Changed" }, { status: 409 });
    }
    return Response.json(shown(Object.assign(note, { canvas, canvasVersion: version + 1 })));
  }
  if (action === "versions") {
    const version = state.versions.find((one) => one.id === versionId);
    if (!version) {
      return Response.json(state.versions);
    }
    if (method === "GET") {
      return Response.json(version);
    }
    const { content, canvas } = version;
    const steps = { version: note.version + 1, canvasVersion: note.canvasVersion + 1 };
    return Response.json(shown(Object.assign(note, { content, canvas, ...steps })));
  }
  if (action === "properties") {
    return Response.json(shown(Object.assign(note, { properties: (body as Note).properties })));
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

function sharesResponse(
  state: FakeVaultState,
  id: string | undefined,
  method: string,
  body: unknown,
) {
  if (method === "GET") {
    return Response.json(state.shares);
  }
  if (method === "POST") {
    const { personIds, teamIds, level } = body as AddSharesInput;
    for (const person of personIds) {
      const share = { id: crypto.randomUUID(), level, team: null, via: null };
      state.shares.push({ ...share, person: { id: person, name: "Hampter", image: null } });
    }
    for (const team of teamIds) {
      const share = { id: crypto.randomUUID(), level, person: null, via: null };
      state.shares.push({ ...share, team: { id: team, name: "Care" } });
    }
    return gone();
  }
  if (method === "DELETE") {
    state.shares = state.shares.filter((share) => share.id !== id);
    return gone();
  }
  Object.assign(state.shares.find((share) => share.id === id) ?? {}, body);
  return gone();
}

function commentsResponse(
  state: FakeVaultState,
  id: string | undefined,
  method: string,
  body: unknown,
) {
  if (method === "GET") {
    return Response.json(state.comments);
  }
  if (method === "DELETE") {
    state.comments = state.comments.filter((comment) => comment.id !== id);
    return gone();
  }
  if (method === "PATCH") {
    const comment = state.comments.find((item) => item.id === id);
    return Response.json(Object.assign(comment ?? {}, body));
  }
  const { text, ...place } = body as AddNoteCommentInput;
  const comment = { ...fakeComment(text), ...place };
  state.comments.push(comment);
  return Response.json(comment, { status: 201 });
}

// Something that is moved leaves the vault; nothing arrives, as all vaults are the same one here.
function transferResponse(state: FakeVaultState, id: string, { vaultId, copy }: TransferInput) {
  if (!copy) {
    state.notes = state.notes.filter((note) => note.id !== id && note.folderId !== id);
    state.folders = state.folders.filter((folder) => folder.id !== id);
  }
  return Response.json({ vaultId, id });
}

const VAULT = /^\/api\/(?:vaults\/[\w-]+|(?:company\/|(?:projects|teams)\/[\w-]+\/)?vault)(.*)$/;

export function vaultResponse(state: FakeVaultState, url: string, method: string, body: unknown) {
  const [, rest] = VAULT.exec(url) ?? [];
  if (url === "/api/shared-with-me") {
    return Response.json(state.sharedVaults);
  }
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
  if (kind === "links") {
    const links = state.notes.flatMap(({ id, content }) =>
      noteLinks(content).map(({ target }) => ({ from: id, to: target })),
    );
    return Response.json(links);
  }
  if (kind === "settings") {
    state.vaultInfo.settings = body as VaultSettings;
    return gone();
  }
  if (kind === "daily") {
    const { day } = body as { day: string };
    const found = state.notes.find(({ title }) => title === day);
    if (found) {
      return Response.json(shown(found));
    }
    return add(state, fakeNote(day, "", state.vaultInfo.settings?.dailyFolderId));
  }
  if (kind === "tags") {
    const { from, to } = body as { from: string; to: string };
    for (const note of state.notes) {
      note.content = renameTagIn(note.content, from, to);
    }
    return gone();
  }
  if (more[1] === "transfer") {
    return transferResponse(state, more[0] ?? "", body as TransferInput);
  }
  if (kind === "import") {
    if (!(body instanceof Blob) || body.size === 0) {
      return Response.json({ message: "This file isn't a zip that can be read" }, { status: 400 });
    }
    state.notes.push(fakeNote("Imported", "", new URLSearchParams(query).get("folderId")));
    const skipped = [{ path: "img/unused.png", reason: "no note shows it" }];
    return Response.json({ notes: 1, folders: 0, files: 2, skipped }, { status: 201 });
  }
  if (kind === "folders") {
    return folderResponse(state, more[0], method, body);
  }
  if (kind === "shares") {
    return sharesResponse(state, more[0], method, body);
  }
  if (more[1] === "comments") {
    return commentsResponse(state, more[2], method, body);
  }
  if (kind === "notes") {
    return noteResponse(state, more, method, body);
  }
  return Response.json({
    ...state.vaultInfo,
    folders: state.folders,
    notes: state.notes.map((note) => ({ ...note, tags: tagsOf(note.content, note.properties) })),
    properties: state.notes
      .flatMap(({ properties }) => properties)
      .filter(({ type }) => type !== "tags"),
  });
}
