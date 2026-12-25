import {
  NOTE_CONTENT_MAX,
  NOTE_TITLE_MAX,
  noteTitleFrom,
  type VaultImport,
} from "@devidian/shared";
import { strFromU8 } from "fflate";
import { posix } from "node:path";
import type { StoredFolder } from "../vault/vault-view.js";
import { convertLinks, type Places } from "./convert-links.js";
import { nameGiver } from "./file-names.js";
import { readFrontmatter } from "./frontmatter.js";
import { withImportedImages } from "./canvas-images.js";
import { fromJsonCanvas, type ReadCanvas } from "./json-canvas.js";
import type { PackedFile } from "./read-zip.js";
import type { NewContents, WholeNote } from "./vault-zip.repository.js";

const NOTES_MAX = 10_000;
const TEXT = /\.(md|canvas)$/i;

interface Entry extends PackedFile {
  // Where it is, without a folder that holds everything.
  path: string;
}

export interface Reading {
  // The notes and drawings, which are read first.
  texts: Entry[];
  others: Entry[];
  skipped: VaultImport["skipped"];
}

// Leaves out settings, the bin and what computers add by themselves.
function isHidden(path: string) {
  return path.split("/").some((part) => part.startsWith(".") || part === "__MACOSX");
}

export function sortEntries(files: PackedFile[]): Reading {
  const shown = files
    .map((file) => ({ ...file, path: posix.normalize(file.name.replaceAll("\\", "/")) }))
    .filter(({ path }) => !isHidden(path));
  const tops = new Set(shown.map(({ path }) => path.split("/")[0]));
  const [top] = tops;
  const wrapped = tops.size === 1 && shown.every(({ path }) => path.includes("/"));
  const entries = shown.map((entry) => {
    if (!wrapped || top === undefined) {
      return entry;
    }
    return { ...entry, path: entry.path.slice(top.length + 1) };
  });
  const skipped: VaultImport["skipped"] = [];
  const texts = entries.filter(({ path, size }) => {
    if (!TEXT.test(path)) {
      return false;
    }
    // A drawing can be bigger than a text; what is left of it has its own limits.
    if (size > NOTE_CONTENT_MAX * 10) {
      skipped.push({ path, reason: "too long" });
      return false;
    }
    return true;
  });
  return { texts, others: entries.filter(({ path }) => !TEXT.test(path)), skipped };
}

interface Current {
  vaultId: string;
  userId: string;
  // Where it all goes.
  folderId: string | null;
  folders: StoredFolder[];
  titles: string[];
}

export interface Built extends NewContents {
  // Which files in the zip the notes show, by the id they get.
  wanted: { id: string; name: string; entry: Entry }[];
}

const withoutExtension = (path: string) => path.replace(TEXT, "");
const folderOf = (path: string) => posix.dirname(path).replace(/^\.$/, "");
const lower = (text: string) => text.toLowerCase();

// Finds something by its whole path, or else by its name alone.
function finder<T>(items: [string, T][]) {
  const byPath = new Map(items.map(([path, item]) => [lower(path), item]));
  const byName = new Map(
    [...items].reverse().map(([path, item]) => [lower(posix.basename(path)), item]),
  );
  return (path: string) => {
    const found = byPath.get(lower(path));
    if (found !== undefined || path.includes("/")) {
      return found;
    }
    return byName.get(lower(path));
  };
}

export function buildImport(
  { texts, others, skipped }: Reading,
  contents: Map<string, Uint8Array>,
  current: Current,
): Built {
  const { vaultId, userId, folderId, folders: existing, titles } = current;
  const folders: NewContents["folders"] = [];
  const folderIds = new Map<string, string | null>([["", folderId]]);

  function idOfFolder(path: string): string | null {
    const known = folderIds.get(lower(path));
    if (known !== undefined) {
      return known;
    }
    const parentId = idOfFolder(folderOf(path));
    const name = posix.basename(path).slice(0, NOTE_TITLE_MAX);
    // One by that name takes in what comes.
    const same = existing.find(
      (folder) => folder.parentId === parentId && lower(folder.name) === lower(name),
    );
    const id = same?.id ?? crypto.randomUUID();
    if (!same) {
      folders.push({ id, parentId, name });
    }
    folderIds.set(lower(path), id);
    return id;
  }

  const giveTitle = nameGiver();
  titles.forEach((title) => giveTitle(title));
  const drawings = new Map<string, ReadCanvas>();
  const drafts = new Map<string, WholeNote & { folder: string }>();

  function addNote(path: string, changes: Partial<WholeNote> & { title: string }) {
    const { title, ...others_ } = changes;
    const folder = folderOf(path);
    drafts.set(lower(path), {
      id: crypto.randomUUID(),
      folderId: null,
      content: "",
      properties: [],
      canvas: null,
      ...others_,
      title: giveTitle(noteTitleFrom(title).slice(0, NOTE_TITLE_MAX - 8)),
      folder,
    });
  }

  function addDrawing(path: string, text: string) {
    const drawing = fromJsonCanvas(text);
    if (!drawing) {
      skipped.push({ path, reason: "not a drawing" });
      return;
    }
    drawings.set(withoutExtension(path), drawing);
  }

  for (const { name, path } of texts) {
    const text = strFromU8(contents.get(name) ?? new Uint8Array(0));
    if (/\.canvas$/i.test(path)) {
      addDrawing(path, text);
      continue;
    }
    if (drafts.size >= NOTES_MAX) {
      skipped.push({ path, reason: "too many notes at once" });
      continue;
    }
    const { title, properties, content } = readFrontmatter(text);
    if (content.length > NOTE_CONTENT_MAX) {
      skipped.push({ path, reason: "too long" });
      continue;
    }
    const base = withoutExtension(path);
    addNote(base, { title: title ?? posix.basename(base), properties, content });
  }
  for (const [path, { canvas }] of drawings) {
    const beside = drafts.get(lower(path));
    if (beside) {
      beside.canvas = canvas;
      continue;
    }
    addNote(path, { title: posix.basename(path), canvas });
  }

  const wanted = new Map<string, Built["wanted"][number]>();
  const entryAt = finder(others.map((entry) => [entry.path, entry]));
  const places: Places = {
    noteAt: finder([...drafts].map(([path, { title }]) => [path, title])),
    fileAt: (path) => {
      const entry = entryAt(path);
      if (!entry) {
        return undefined;
      }
      const before = wanted.get(entry.name);
      if (before) {
        return before;
      }
      const file = { id: crypto.randomUUID(), name: posix.basename(entry.path), entry };
      wanted.set(entry.name, file);
      return file;
    },
  };
  const drawingAt = new Map([...drawings].map(([path, drawing]) => [lower(path), drawing]));
  const notes = [...drafts].map(([path, { folder, ...draft }]) => ({
    ...draft,
    canvas: withImportedImages(drawingAt.get(path), places.fileAt),
    folderId: idOfFolder(folder),
    content: convertLinks(draft.content, folder, places),
  }));
  return { vaultId, userId, folders, notes, files: [], wanted: [...wanted.values()] };
}
