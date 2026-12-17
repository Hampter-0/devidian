import type { Person } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import type { ProjectInfo } from "../task-list-context.js";

interface ProjectChoiceProps {
  project: ProjectInfo;
  query: string;
  // Who can see the project; the first few show as faces.
  people: Person[];
  className: string;
  first: boolean;
  onPick: () => void;
}

// The name with the part you typed in bold, so you see why it matches.
function Highlighted({ name, query }: { name: string; query: string }) {
  const start = name.toLowerCase().indexOf(query.toLowerCase());
  if (query === "" || start < 0) {
    return <>{name}</>;
  }
  const end = start + query.length;
  return (
    <>
      {name.slice(0, start)}
      <strong className="font-semibold">{name.slice(start, end)}</strong>
      {name.slice(end)}
    </>
  );
}

export function ProjectChoice(props: ProjectChoiceProps) {
  const { project, query, people, className, first, onPick } = props;
  return (
    <button type="button" data-first={first} onClick={onPick} className={className}>
      <span className="size-3 shrink-0 rounded-[3px]" style={{ backgroundColor: project.color }} />
      <span className="min-w-0 flex-1 truncate">
        <Highlighted name={project.name} query={query} />
      </span>
      <span className="flex shrink-0 -space-x-1.5">
        {people.slice(0, 4).map((person) => (
          <Avatar
            key={person.id}
            name={person.name}
            src={person.image}
            size="sm"
            className="ring-2 ring-panel-raised"
          />
        ))}
      </span>
    </button>
  );
}
