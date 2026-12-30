import { useViewport, ViewportPortal } from "@xyflow/react";
import { usePointers } from "../../lib/live/use-pointers.js";
import { PointerMark } from "./PointerMark.js";

// The pointers of the others on a board, as big at any zoom.
export function LivePointers({ place }: { place: string }) {
  const pointers = usePointers(place);
  const { zoom } = useViewport();
  return (
    <ViewportPortal>
      {pointers.map((visitor) => (
        <div
          key={visitor.id}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-1000 origin-top-left transition-transform duration-75 ease-linear"
          style={{
            transform: `translate(${String(visitor.at.x)}px, ${String(visitor.at.y)}px) scale(${String(1 / zoom)})`,
          }}
        >
          <PointerMark visitor={visitor} />
        </div>
      ))}
    </ViewportPortal>
  );
}
