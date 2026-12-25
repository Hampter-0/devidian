import { sameTitle, type Vault } from "@devidian/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { showProblem } from "../../components/ui/toasts.js";
import { ApiError } from "../../lib/api.js";
import { renameTag } from "./properties.api.js";
import { useDaily } from "./use-daily.js";
import { useTransfer } from "./use-transfer.js";
import { useOpenFolders } from "./use-open-folders.js";
import {
  createFolder,
  createNote,
  deleteFolder,
  deleteNote,
  duplicateNote,
  updateFolder,
  updateNote,
} from "./vault.api.js";
import type { ImportPlace } from "./components/ImportNotesDialog.js";
import { canFill } from "./rights.js";
import type { ShareSubject } from "./share.api.js";
import { isInside, pathTo, type TreeItem } from "./vault-tree.js";

interface VaultInput {
  base: string;
  vault: Vault;
  openId: string | undefined;
  onOpen: (id: string | undefined) => Promise<void>;
}

// The vault's folders and notes, and what you can do with them.
export function useVault({ base, vault, openId, onOpen }: VaultInput) {
  const router = useRouter();
  const navigate = useNavigate();
  const [failure, setFailure] = useState<string>();
  // The folder whose name is being typed, and the note that was just made.
  const [renaming, setRenaming] = useState<string>();
  const [fresh, setFresh] = useState<string>();
  const [deleting, setDeleting] = useState<TreeItem>();
  const [sharing, setSharing] = useState<ShareSubject>();
  const [renamingTag, setRenamingTag] = useState<string>();
  // Where a zip with notes goes.
  const [importing, setImporting] = useState<ImportPlace>();
  const idsTo = (folderId: string | null) => pathTo(vault.folders, folderId).map(({ id }) => id);
  const folderOf = (noteId: string | undefined) =>
    vault.notes.find(({ id }) => id === noteId)?.folderId ?? null;
  const folders = useOpenFolders(base, idsTo(folderOf(openId)));

  async function attempt(action: () => Promise<void>) {
    setFailure(undefined);
    try {
      await action();
      await router.invalidate();
    } catch (error) {
      setFailure("Something went wrong. Try again.");
      if (error instanceof ApiError && error.status < 500) {
        setFailure(error.message);
      }
    }
  }

  async function open(id: string) {
    folders.open(idsTo(folderOf(id)));
    await onOpen(id);
  }

  function addNote(folderId: string | null, title?: string) {
    return attempt(async () => {
      const made = await createNote(base, { title, folderId });
      folders.open(idsTo(folderId));
      setFresh(made.id);
      await onOpen(made.id);
    });
  }

  function addCanvas(folderId: string | null) {
    return attempt(async () => {
      const made = await createNote(base, { folderId });
      folders.open(idsTo(folderId));
      setFresh(made.id);
      await onOpen(made.id);
      await navigate({
        to: ".",
        search: (before) => ({ ...before, view: "canvas" as const }),
        replace: true,
      });
    });
  }

  const daily = useDaily({
    base,
    attempt,
    onMade: ({ id, folderId }) => {
      folders.open(idsTo(folderId));
      return onOpen(id);
    },
  });

  function holdsOpenNote(item: TreeItem) {
    if (item.kind === "note") {
      return item.id === openId;
    }
    return isInside(vault.folders, folderOf(openId), item.id);
  }

  // Leaving the note first saves it, which it can't be once it is gone.
  async function leave(item: TreeItem) {
    if (holdsOpenNote(item)) {
      await onOpen(undefined);
    }
  }

  const transfers = useTransfer({ base, attempt, leave });

  return {
    base,
    vault,
    openId,
    folders,
    failure,
    renaming,
    setRenaming,
    fresh,
    deleting,
    setDeleting,
    sharing,
    setSharing,
    ...daily,
    ...transfers,
    importing,
    setImporting,
    renamingTag,
    setRenamingTag,
    open,
    addNote,
    addCanvas,
    // Follows a link; without a note by that name it makes one.
    openTitle: (title: string) => {
      const found = vault.notes.find((note) => sameTitle(note.title, title));
      if (found) {
        return open(found.id);
      }
      if (!canFill(vault, folderOf(openId))) {
        showProblem(`There is no note called ${title} here that you can open.`);
        return Promise.resolve();
      }
      return addNote(folderOf(openId), title);
    },
    addFolder: (parentId: string | null) =>
      attempt(async () => {
        const made = await createFolder(base, { name: "New folder", parentId });
        folders.open(idsTo(parentId));
        setRenaming(made.id);
      }),
    renameFolder: (id: string, name: string) => {
      setRenaming(undefined);
      const before = vault.folders.find((folder) => folder.id === id)?.name;
      if (name.trim() === "" || name.trim() === before) {
        return Promise.resolve();
      }
      return attempt(() => updateFolder(base, id, { name }));
    },
    renameNote: async (id: string) => {
      setFresh(id);
      await open(id);
    },
    duplicate: (id: string) =>
      attempt(async () => {
        const made = await duplicateNote(base, id);
        setFresh(made.id);
        await onOpen(made.id);
      }),
    move: (item: TreeItem, folderId: string | null) =>
      attempt(async () => {
        if (item.kind === "folder") {
          await updateFolder(base, item.id, { parentId: folderId });
        } else {
          await updateNote(base, item.id, { folderId });
        }
        folders.open(idsTo(folderId));
      }),
    renameTag: (from: string, to: string) =>
      attempt(async () => {
        setRenamingTag(undefined);
        // Leaving the open note saves it, and coming back shows it with the new name.
        if (openId) {
          await onOpen(undefined);
        }
        try {
          await renameTag(base, { from, to });
        } finally {
          if (openId) {
            await onOpen(openId);
          }
        }
      }),
    remove: (item: TreeItem) =>
      attempt(async () => {
        setDeleting(undefined);
        await leave(item);
        if (item.kind === "folder") {
          await deleteFolder(base, item.id);
        } else {
          await deleteNote(base, item.id);
        }
      }),
  };
}

export type VaultState = ReturnType<typeof useVault>;
