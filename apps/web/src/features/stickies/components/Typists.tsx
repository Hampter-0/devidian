import type { Person } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { personColor } from "../../../lib/person-color.js";
import { textColorFor } from "../../../lib/text-color.js";

// Who else is typing in a note, above its corner.
export function Typists({ people = [] }: { people?: Person[] }) {
  if (people.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Typing" className="absolute -top-3 left-2 z-10 flex gap-1">
      {people.map(({ id, name, image }) => {
        const color = personColor(id);
        return (
          <li
            key={id}
            className="flex max-w-32 items-center gap-1 rounded-full py-0.5 pr-2 pl-0.5 text-[11px] font-medium shadow"
            style={{ backgroundColor: color, color: textColorFor(color) }}
          >
            <Avatar name={name} src={image} className="size-4 text-[7px]" />
            <span className="truncate">{name}</span>
          </li>
        );
      })}
    </ul>
  );
}
