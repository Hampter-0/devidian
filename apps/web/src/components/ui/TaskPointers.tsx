import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { usePointers } from "../../lib/live/use-pointers.js";
import { useTellTaskPointer } from "../../lib/live/use-tell-task-pointer.js";
import { TaskPointer } from "./TaskPointer.js";

interface TaskPointersProps {
  place: string;
  // What the tasks are in.
  area: RefObject<HTMLElement | null>;
}

// The pointers of the others on the tasks of a project, and yours for them.
export function TaskPointers({ place, area }: TaskPointersProps) {
  const pointers = usePointers(place);
  useTellTaskPointer(place, area);
  return createPortal(
    pointers
      .filter(({ at }) => at.task)
      .map((pointer) => <TaskPointer key={pointer.id} pointer={pointer} area={area} />),
    document.body,
  );
}
