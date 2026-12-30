import type { LiveVisitor } from "@devidian/shared";
import { cn } from "../../lib/cn.js";
import { personColor } from "../../lib/person-color.js";
import { textColorFor } from "../../lib/text-color.js";

function nameOf({ person, assistant }: LiveVisitor) {
  if (assistant) {
    return `${assistant.name} - ${person.name}`;
  }
  return person.name;
}

interface PointerMarkProps {
  visitor: LiveVisitor;
  // Puts the name on the other side, for near the right edge of the screen.
  nameLeft?: boolean;
}

// Someone's pointer with their name, in their own colour.
export function PointerMark({ visitor, nameLeft = false }: PointerMarkProps) {
  const color = personColor(visitor.person.id);
  const logo = visitor.assistant?.logo;
  return (
    <>
      <svg viewBox="0 0 16 16" className="size-4 drop-shadow">
        <path d="M1 1l5 14 2.5-6.5L15 6z" fill={color} stroke="#ffffff" strokeWidth="1" />
      </svg>
      <span
        className={cn(
          "ml-3 flex w-max max-w-48 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
          nameLeft && "ml-1 -translate-x-full",
        )}
        style={{ backgroundColor: color, color: textColorFor(color) }}
      >
        {logo && (
          <span className="-ml-1 flex size-4 shrink-0 items-center justify-center rounded-full bg-panel">
            <img src={`/logos/${logo}.svg`} alt="" className="size-2.5 object-contain" />
          </span>
        )}
        <span className="truncate">{nameOf(visitor)}</span>
      </span>
    </>
  );
}
