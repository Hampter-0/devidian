import type { Person } from "@devidian/shared";
import { Avatar } from "../Avatar.js";
import { Tooltip } from "../Tooltip.js";

const FACES = 4;

// Who voted for something; all their names show under the pointer.
export function Voters({ people }: { people: Person[] }) {
  if (people.length === 0) {
    return null;
  }
  const names = people.map(({ name }) => name).join(", ");
  return (
    <Tooltip content={names}>
      <span role="img" aria-label={`Voted by ${names}`} className="flex -space-x-1.5">
        {people.slice(0, FACES).map(({ id, name, image }) => (
          <Avatar
            key={id}
            name={name}
            src={image}
            size="sm"
            className="size-5 text-[8px] ring-2 ring-panel"
          />
        ))}
      </span>
    </Tooltip>
  );
}
