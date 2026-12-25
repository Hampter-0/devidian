import { PROJECT_COLORS } from "@devidian/shared";
import { useViewport, ViewportPortal } from "@xyflow/react";
import { textColorFor } from "../../lib/text-color.js";
import { usePointers } from "../../lib/live/use-pointers.js";

// The same person has the same colour on everyone's screen.
function colorOf(userId: string) {
  let sum = 0;
  for (const letter of userId) {
    sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  }
  return PROJECT_COLORS[sum % PROJECT_COLORS.length] ?? "#7c5cff";
}

// The pointers of the others on a board, as big at any zoom.
export function LivePointers({ place }: { place: string }) {
  const pointers = usePointers(place);
  const { zoom } = useViewport();
  return (
    <ViewportPortal>
      {pointers.map(({ id, person, at }) => {
        const color = colorOf(person.id);
        return (
          <div
            key={id}
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 z-1000 origin-top-left transition-transform duration-75 ease-linear"
            style={{
              transform: `translate(${String(at.x)}px, ${String(at.y)}px) scale(${String(1 / zoom)})`,
            }}
          >
            <svg viewBox="0 0 16 16" className="size-4 drop-shadow">
              <path d="M1 1l5 14 2.5-6.5L15 6z" fill={color} stroke="#ffffff" strokeWidth="1" />
            </svg>
            <span
              className="ml-3 block w-max max-w-40 truncate rounded-full px-2 py-0.5 text-xs font-medium"
              style={{ backgroundColor: color, color: textColorFor(color) }}
            >
              {person.name}
            </span>
          </div>
        );
      })}
    </ViewportPortal>
  );
}
