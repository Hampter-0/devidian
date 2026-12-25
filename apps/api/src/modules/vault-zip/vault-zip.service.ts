import { FILE_NAME_MAX, type VaultImport } from "@devidian/shared";
import { Readable } from "node:stream";
import type { FileStorage } from "../../uploads/file-storage.js";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { FoldersRepository } from "../vault/folders.repository.js";
import type { HomesRepository } from "../vault/homes.repository.js";
import type { NotesRepository } from "../vault/notes.repository.js";
import type { FindVault, VaultScope } from "../vault/vault-home.js";
import { canHold, mayFill, type VaultProblem } from "../vault/vault-rules.js";
import { filesInZip, NotAZipError, readAll, unpack } from "./read-zip.js";
import { exportEntries } from "./vault-export.js";
import { buildImport, sortEntries } from "./vault-import.js";
import type { VaultZipRepository } from "./vault-zip.repository.js";
import { writeZip } from "./write-zip.js";

export interface VaultZipService {
  // Everything this person can read in the vault.
  export: (scope: VaultScope) => Promise<{ name: string; content: Readable } | undefined>;
  import: (
    scope: VaultScope,
    folderId: string | null,
    zip: Readable,
  ) => Promise<VaultImport | VaultProblem | "not-a-zip">;
}

interface VaultZipParts {
  vaultOf: FindVault;
  homes: Pick<HomesRepository, "find">;
  folders: Pick<FoldersRepository, "list">;
  notes: Pick<NotesRepository, "list">;
  contents: VaultZipRepository;
  storage: Pick<FileStorage, "read">;
  files: StoredFiles;
}

export function createVaultZipService(parts: VaultZipParts): VaultZipService {
  const { vaultOf, homes, folders, notes, contents, storage, files } = parts;

  async function readImport(zip: Readable) {
    const packed = await readAll(zip, files.maxBytes);
    try {
      const reading = sortEntries(filesInZip(packed));
      return { packed, reading, texts: new Map(unpack(packed, reading.texts)) };
    } catch (error) {
      if (error instanceof NotAZipError) {
        return undefined;
      }
      throw error;
    }
  }

  return {
    export: async (scope) => {
      const room = await vaultOf(scope);
      const home = room && (await homes.find(room.vaultId));
      if (!home) {
        return undefined;
      }
      const [allFolders, allNotes, allFiles] = await Promise.all([
        folders.list(room.vaultId),
        contents.notes(room.vaultId),
        contents.files(room.vaultId),
      ]);
      const seen = {
        folders: allFolders.filter(({ id }) => room.levelIn(id) !== undefined),
        notes: allNotes.filter((note) => room.levelOf(note) !== undefined),
        files: allFiles,
      };
      return { name: `${home.name}.zip`, content: writeZip(exportEntries(seen, storage)) };
    },
    import: async (scope, folderId, zip) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      const { vaultId } = room;
      if (!(await canHold(folders, vaultId, folderId))) {
        return "invalid-folder";
      }
      if (!mayFill(room, folderId)) {
        return "forbidden";
      }
      const read = await readImport(zip);
      if (!read) {
        return "not-a-zip";
      }
      const { packed, reading, texts } = read;
      const built = buildImport(reading, texts, {
        vaultId,
        userId: scope.actor.id,
        folderId,
        folders: await folders.list(vaultId),
        titles: (await notes.list(vaultId)).map(({ title }) => title),
      });
      const byName = new Map(built.wanted.map((file) => [file.entry.name, file]));
      const small = built.wanted.filter(({ entry }) => {
        if (entry.size <= files.maxBytes) {
          return true;
        }
        reading.skipped.push({ path: entry.path, reason: "too big" });
        return false;
      });
      const entries = small.map(({ entry }) => entry);
      for (const [name, bytes] of unpack(packed, entries)) {
        const file = byName.get(name);
        if (file) {
          const fileId = await files.store(Readable.from([Buffer.from(bytes)]));
          built.files.push({ id: file.id, fileId, name: file.name.slice(-FILE_NAME_MAX) });
        }
      }
      await contents.add(built);
      const used = new Set(entries.map(({ name }) => name));
      const unused = reading.others.filter(({ name }) => !used.has(name));
      const known = new Set(reading.skipped.map(({ path }) => path));
      reading.skipped.push(
        ...unused
          .filter(({ path }) => !known.has(path))
          .map(({ path }) => ({ path, reason: "no note shows it" })),
      );
      return {
        notes: built.notes.length,
        folders: built.folders.length,
        files: built.files.length,
        skipped: reading.skipped,
      };
    },
  };
}
