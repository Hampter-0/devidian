import {
  ArrowRightLeft,
  Copy,
  FilePlus2,
  FolderInput,
  FolderPlus,
  Link,
  Pencil,
  PenTool,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import type { DropdownMenuItem } from "../../components/ui/DropdownMenu.js";
import { canChange, canFill, canMoveTo, canShare } from "./rights.js";
import { subjectOf } from "./share.api.js";
import { templateItems } from "./template-menu.js";
import type { VaultState } from "./use-vault.js";
import { copyVaultLink } from "./vault-link.js";
import { pathName, type TreeItem } from "./vault-tree.js";

function moveItems(state: VaultState, item: TreeItem): DropdownMenuItem[] {
  const { folders } = state.vault;
  const places = folders
    .filter((folder) => canMoveTo(state.vault, item, folder.id))
    .map(({ id }) => ({ id, label: pathName(folders, id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const targets = places.map(({ id, label }) => ({
    id,
    label,
    onSelect: () => void state.move(item, id),
  }));
  if (!canMoveTo(state.vault, item, null)) {
    return targets;
  }
  const top = { id: "top", label: "Top of the vault", onSelect: () => void state.move(item, null) };
  return [top, ...targets];
}

// What you can do with a note or folder in the tree.
export function itemMenu(state: VaultState, item: TreeItem): DropdownMenuItem[] {
  const isFolder = item.kind === "folder";
  const { vault } = state;
  const items: DropdownMenuItem[] = [];
  if (isFolder && canFill(vault, item.id)) {
    items.push(
      {
        label: "New note",
        icon: <FilePlus2 />,
        onSelect: () => void state.addNote(item.id),
      },
      {
        label: "New canvas",
        icon: <PenTool />,
        onSelect: () => void state.addCanvas(item.id),
      },
      ...templateItems(state, item.id),
      {
        label: "New folder",
        icon: <FolderPlus />,
        onSelect: () => void state.addFolder(item.id),
      },
      {
        label: "Import notes here",
        icon: <Upload />,
        onSelect: () => {
          state.setImporting({ folderId: item.id, name: item.name });
        },
      },
    );
  }
  if (canChange(vault, item)) {
    items.push({
      label: "Rename",
      icon: <Pencil />,
      onSelect: () => {
        if (isFolder) {
          state.setRenaming(item.id);
          return;
        }
        void state.renameNote(item.id);
      },
    });
  }
  if (!isFolder && canFill(vault, item.parentId)) {
    items.push({
      label: "Duplicate",
      icon: <Copy />,
      onSelect: () => void state.duplicate(item.id),
    });
  }
  const places = moveItems(state, item);
  if (places.length > 0) {
    items.push({ label: "Move to", icon: <FolderInput />, items: places });
  }
  items.push({
    label: "To another vault",
    icon: <ArrowRightLeft />,
    onSelect: () => {
      state.setTransferring(item);
    },
  });
  if (canShare(vault)) {
    items.push({
      label: "Share",
      icon: <UserPlus />,
      onSelect: () => {
        state.setSharing(subjectOf(item));
      },
    });
  }
  items.push({
    label: "Copy link",
    icon: <Link />,
    onSelect: () => void copyVaultLink(vault.id, subjectOf(item)),
  });
  if (!canFill(vault, item.parentId)) {
    return items;
  }
  items.push({
    label: "Delete",
    icon: <Trash2 />,
    danger: true,
    separated: true,
    onSelect: () => {
      state.setDeleting(item);
    },
  });
  return items;
}
