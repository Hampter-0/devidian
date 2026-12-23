import type { Folder } from "@devidian/shared";
import { ChevronRight, Folder as FolderIcon } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { useVaultContext } from "../vault-context.js";
import { FolderNameInput } from "./FolderNameInput.js";
import { TreeLevel } from "./TreeLevel.js";
import { TreeRow } from "./TreeRow.js";

interface FolderRowProps {
  folder: Folder;
  depth: number;
}

export function FolderRow({ folder, depth }: FolderRowProps) {
  const { folders, drag, renaming, renameFolder } = useVaultContext();
  const { id, name, parentId } = folder;
  const open = folders.isOpen(id);
  return (
    <li
      {...drag.target(id)}
      className={cn("rounded-md", drag.isOver(id) && "bg-obsidian-500/15 ring-1 ring-obsidian-500")}
    >
      <TreeRow item={{ kind: "folder", id, name, parentId }} depth={depth}>
        {renaming === id && (
          <FolderNameInput name={name} onDone={(next) => void renameFolder(id, next)} />
        )}
        {renaming !== id && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => {
              folders.toggle(id);
            }}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left [&_svg]:size-4 [&_svg]:shrink-0"
          >
            <ChevronRight className={cn("transition-transform", open && "rotate-90")} />
            <FolderIcon />
            <span className="truncate">{name}</span>
          </button>
        )}
      </TreeRow>
      {open && <TreeLevel folderId={id} depth={depth + 1} />}
    </li>
  );
}
