import type { Section, Task } from "@devidian/shared";
import { useState, type DragEvent } from "react";

export type Dragging = { kind: "task"; tasks: Task[] } | { kind: "section"; section: Section };

export type DropSpot =
  | { kind: "task"; sectionId: string | null; index: number }
  | { kind: "section"; index: number }
  // Onto a task, to become its subtask.
  | { kind: "nest"; parentId: string }
  // Between a task's subtasks.
  | { kind: "subtask"; parentId: string; index: number };

interface DropHandlers {
  task: (tasks: Task[], sectionId: string | null, index: number) => void;
  section: (section: Section, index: number) => void;
  nest: (tasks: Task[], parentId: string) => void;
  subtask: (tasks: Task[], parentId: string, index: number) => void;
}

// The top and bottom quarter of a task drop before or after it; the middle drops onto it.
export function dropZone(event: DragEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  const at = (event.clientY - box.top) / box.height;
  if (at < 0.25) {
    return "before";
  }
  if (at > 0.75) {
    return "after";
  }
  return "onto";
}

function draggedKind(spot: DropSpot) {
  if (spot.kind === "section") {
    return "section";
  }
  return "task";
}

// True when the pointer is in the lower half of the element, so the drop goes after it.
export function inLowerHalf(event: DragEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return event.clientY > box.top + box.height / 2;
}

// True when the pointer is in the right half, for columns that sit side by side.
export function inRightHalf(event: DragEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return event.clientX > box.left + box.width / 2;
}

function sameSpot(a: DropSpot | null, b: DropSpot) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function useDragAndDrop(onDrop: DropHandlers) {
  const [dragging, setDragging] = useState<Dragging | null>(null);
  const [spot, setSpot] = useState<DropSpot | null>(null);

  function end() {
    setDragging(null);
    setSpot(null);
  }

  return {
    dragging,
    spot,
    start: (event: DragEvent<HTMLElement>, item: Dragging, image: Element | null) => {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "");
      if (image) {
        event.dataTransfer.setDragImage(image, 24, 16);
      }
      setDragging(item);
    },
    over: (event: DragEvent<HTMLElement>, next: DropSpot) => {
      if (dragging?.kind !== draggedKind(next)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!sameSpot(spot, next)) {
        setSpot(next);
      }
    },
    drop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (dragging?.kind === "task" && spot?.kind === "task") {
        onDrop.task(dragging.tasks, spot.sectionId, spot.index);
      }
      if (dragging?.kind === "task" && spot?.kind === "subtask") {
        onDrop.subtask(dragging.tasks, spot.parentId, spot.index);
      }
      if (dragging?.kind === "task" && spot?.kind === "nest") {
        onDrop.nest(dragging.tasks, spot.parentId);
      }
      if (dragging?.kind === "section" && spot?.kind === "section") {
        onDrop.section(dragging.section, spot.index);
      }
      end();
    },
    end,
  };
}

export type DragAndDrop = ReturnType<typeof useDragAndDrop>;
