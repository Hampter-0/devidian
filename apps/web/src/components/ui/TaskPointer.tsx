import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { createGlide } from "../../lib/live/glide.js";
import { spotOf } from "../../lib/live/task-spots.js";
import type { ShownPointer } from "../../lib/live/use-pointers.js";
import { PointerMark } from "./PointerMark.js";

// As wide as a name gets, with its pointer.
const NAME_ROOM = 210;

interface TaskPointerProps {
  pointer: ShownPointer;
  area: RefObject<HTMLElement | null>;
}

// One pointer on the tasks. It is moved outside of React, as that happens on every frame.
export function TaskPointer({ pointer, area }: TaskPointerProps) {
  const mark = useRef<HTMLDivElement>(null);
  const [glide] = useState(() => createGlide());
  const [nameLeft, setNameLeft] = useState(false);

  const draw = useEffectEvent((time: number) => {
    const spot = area.current && spotOf(area.current, pointer.at);
    if (!mark.current) {
      return;
    }
    // It fades out where it was.
    mark.current.style.opacity = String(Number(Boolean(spot)));
    if (spot) {
      const { x, y } = glide(pointer.at, spot, time);
      mark.current.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
      setNameLeft(x + NAME_ROOM > window.innerWidth);
    }
  });
  useEffect(() => {
    let frame = requestAnimationFrame(function next(time) {
      draw(time);
      frame = requestAnimationFrame(next);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={mark}
      aria-hidden
      style={{ opacity: 0 }}
      className="pointer-events-none fixed top-0 left-0 z-40 transition-opacity duration-150"
    >
      <PointerMark visitor={pointer} nameLeft={nameLeft} />
    </div>
  );
}
