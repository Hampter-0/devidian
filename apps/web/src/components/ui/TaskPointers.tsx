import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { usePointers } from "../../lib/live/use-pointers.js";
import { pointerAt } from "../../lib/live/task-spots.js";
import { useTellMouse } from "../../lib/live/use-tell-mouse.js";
import { TaskPointer } from "./TaskPointer.js";

interface TaskPointersProps {
  place: string;
  // What the tasks are in.
  area: RefObject<HTMLElement | null>;
}

// The pointers of the others on the tasks of a project, and yours for them.
export function TaskPointers({ place, area }: TaskPointersProps) {
  const pointers = usePointers(place);
  useTellMouse(place, (spot) => area.current && pointerAt(area.current, spot));
  return createPortal(
    pointers
      .filter(({ at }) => at.task)
      .map((pointer) => <TaskPointer key={pointer.id} pointer={pointer} area={area} />),
    document.body,
  );
}
