import type { Folder } from "@devidian/shared";
import { useState, type DragEvent } from "react";
import { canGoIn, type TreeItem } from "./vault-tree.js";

// Drags notes and folders into another folder, or to the top of the vault.
export function useTreeDrag(
  folders: Folder[],
  onMove: (item: TreeItem, folderId: string | null) => void,
) {
  const [dragging, setDragging] = useState<TreeItem>();
  const [over, setOver] = useState<string | null>();

  function stop() {
    setDragging(undefined);
    setOver(undefined);
  }

  return {
    isOver: (folderId: string | null) => dragging !== undefined && over === folderId,
    source: (item: TreeItem) => ({
      draggable: true,
      onDragStart: (event: DragEvent) => {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", item.name);
        setDragging(item);
      },
      onDragEnd: stop,
    }),
    target: (folderId: string | null) => ({
      onDragOver: (event: DragEvent) => {
        if (!dragging) {
          return;
        }
        event.stopPropagation();
        if (!canGoIn(folders, dragging, folderId)) {
          setOver(undefined);
          return;
        }
        event.preventDefault();
        setOver(folderId);
      },
      onDrop: (event: DragEvent) => {
        if (!dragging) {
          return;
        }
        event.stopPropagation();
        event.preventDefault();
        if (canGoIn(folders, dragging, folderId)) {
          onMove(dragging, folderId);
        }
        stop();
      },
    }),
  };
}

export type TreeDrag = ReturnType<typeof useTreeDrag>;
