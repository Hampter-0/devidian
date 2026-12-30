import { useEffect } from "react";
import { createPortal } from "react-dom";
import { usePointers, useTellPointer } from "../../lib/live/use-pointers.js";
import { useTaskSpots } from "../../lib/live/use-task-spots.js";
import { PointerMark } from "./PointerMark.js";

// As wide as a name gets, with its pointer.
const NAME_ROOM = 210;

// The pointers of the others on the tasks of a project, and yours for them.
export function TaskPointers({ place }: { place: string }) {
  const spots = useTaskSpots(usePointers(place));
  const tellPointer = useTellPointer(place);

  useEffect(() => {
    let told = false;
    function leave() {
      if (told) {
        told = false;
        tellPointer(null);
      }
    }
    function move({ target, clientX, clientY, pointerType }: PointerEvent) {
      const element = target instanceof Element && target.closest<HTMLElement>("[data-task]");
      if (!element || pointerType !== "mouse") {
        leave();
        return;
      }
      const box = element.getBoundingClientRect();
      told = true;
      tellPointer({
        task: element.dataset.task,
        x: (clientX - box.left) / box.width,
        y: (clientY - box.top) / box.height,
      });
    }
    document.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      leave();
    };
  }, [tellPointer]);

  return createPortal(
    spots.map(({ visitor, x, y }) => (
      <div
        key={visitor.id}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-40 transition-transform duration-100 ease-linear"
        style={{ transform: `translate(${String(x)}px, ${String(y)}px)` }}
      >
        <PointerMark visitor={visitor} nameLeft={x + NAME_ROOM > window.innerWidth} />
      </div>
    )),
    document.body,
  );
}
