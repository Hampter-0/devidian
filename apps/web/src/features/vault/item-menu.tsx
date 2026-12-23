import { Copy, FilePlus2, FolderInput, FolderPlus, Pencil, Trash2 } from "lucide-react";
import type { DropdownMenuItem } from "../../components/ui/DropdownMenu.js";
import type { VaultState } from "./use-vault.js";
import { canGoIn, pathName, type TreeItem } from "./vault-tree.js";

function moveItems(state: VaultState, item: TreeItem): DropdownMenuItem[] {
  const { folders } = state.vault;
  const places = folders
    .filter((folder) => canGoIn(folders, item, folder.id))
    .map(({ id }) => ({ id, label: pathName(folders, id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const targets = places.map(({ id, label }) => ({
    id,
    label,
    onSelect: () => void state.move(item, id),
  }));
  if (!canGoIn(folders, item, null)) {
    return targets;
  }
  const top = { id: "top", label: "Top of the vault", onSelect: () => void state.move(item, null) };
  return [top, ...targets];
}

// What you can do with a note or folder in the tree.
export function itemMenu(state: VaultState, item: TreeItem): DropdownMenuItem[] {
  const isFolder = item.kind === "folder";
  const items: DropdownMenuItem[] = [];
  if (isFolder) {
    items.push(
      {
        label: "New note",
        icon: <FilePlus2 />,
        onSelect: () => void state.addNote(item.id),
      },
      {
        label: "New folder",
        icon: <FolderPlus />,
        onSelect: () => void state.addFolder(item.id),
      },
    );
  }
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
  if (!isFolder) {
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
