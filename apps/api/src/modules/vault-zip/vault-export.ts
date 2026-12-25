import { attachmentIdsIn, attachmentPath, canvasFileIds, renameLinks } from "@devidian/shared";
import type { FileStorage } from "../../uploads/file-storage.js";
import type { StoredFolder } from "../vault/vault-view.js";
import { nameGiver, safeName, splitExtension } from "./file-names.js";
import { withFrontmatter } from "./frontmatter.js";
import { toJsonCanvas } from "./json-canvas.js";
import type { WholeNote } from "./vault-zip.repository.js";
import type { ZipEntry } from "./write-zip.js";

const FILES = "attachments";

interface Contents {
  folders: StoredFolder[];
  notes: WholeNote[];
  files: { id: string; fileId: string; name: string }[];
}

const encodedPath = (path: string) => path.split("/").map(encodeURIComponent).join("/");

// The path of every folder, ending in a slash; the top is empty.
function folderPaths(folders: StoredFolder[]) {
  const paths = new Map<string | null, string>([[null, ""]]);
  const known = new Set(folders.map(({ id }) => id));
  const givers = new Map<string | null, ReturnType<typeof nameGiver>>();
  function pathOf(folder: StoredFolder): string {
    const done = paths.get(folder.id);
    if (done !== undefined) {
      return done;
    }
    let parentId = folder.parentId;
    if (parentId !== null && !known.has(parentId)) {
      parentId = null;
    }
    const parent = folders.find(({ id }) => id === parentId);
    const before = (parent && pathOf(parent)) ?? "";
    const give = givers.get(parentId) ?? nameGiver();
    givers.set(parentId, give);
    const path = `${before}${give(safeName(folder.name))}/`;
    paths.set(folder.id, path);
    return path;
  }
  folders.forEach(pathOf);
  return paths;
}

// A vault as markdown files, the way other apps for notes keep one.
export function* exportEntries(
  { folders, notes, files }: Contents,
  storage: Pick<FileStorage, "read">,
): Generator<ZipEntry> {
  const paths = folderPaths(folders);
  const shown = new Set(
    notes.flatMap(({ content, canvas }) => [...attachmentIdsIn(content), ...canvasFileIds(canvas)]),
  );
  const giveFile = nameGiver();
  const saved = files
    .filter(({ id }) => shown.has(id))
    .map((file) => {
      const [name, extension] = splitExtension(file.name);
      return {
        ...file,
        path: `${FILES}/${giveFile(safeName(name), extension.replace(/[^.\p{L}\p{N}]/gu, ""))}`,
      };
    });
  const filePaths = new Map(saved.map(({ id, path }) => [attachmentPath(id), path]));
  const giveNote = nameGiver();
  const named = notes.map((note) => ({ ...note, name: giveNote(safeName(note.title)) }));
  const renamed = named.filter(({ name, title }) => name !== title);

  for (const note of named) {
    const folder = paths.get(note.folderId) ?? "";
    const up = "../".repeat(folder.split("/").length - 1);
    let { content } = note;
    for (const file of saved) {
      content = content.replaceAll(attachmentPath(file.id), `${up}${encodedPath(file.path)}`);
    }
    for (const { title, name } of renamed) {
      content = renameLinks(content, title, name);
    }
    content = content.replace(/(!\[\[[^\]|#\n]+)#\^canvas(?:\/[^\]|#\n]*)?\]\]/g, "$1.canvas]]");
    let title: string | undefined;
    if (note.name !== note.title) {
      ({ title } = note);
    }
    const path = `${folder}${note.name}`;
    yield { path: `${path}.md`, content: withFrontmatter(content, note.properties, title) };
    if (note.canvas && note.canvas.nodes.length > 0) {
      yield { path: `${path}.canvas`, content: toJsonCanvas(note.canvas, filePaths) };
    }
  }
  for (const { fileId, path } of saved) {
    yield { path, content: storage.read(fileId) };
  }
}
