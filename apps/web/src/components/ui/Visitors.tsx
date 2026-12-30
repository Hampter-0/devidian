import { useLiveLine } from "../../lib/live/use-live-line.js";
import { useVisitors } from "../../lib/live/use-visitors.js";
import { AssistantFace } from "./AssistantFace.js";
import { Avatar } from "./Avatar.js";

const SHOWN = 4;

// Who else has this open right now.
export function Visitors({ place }: { place: string }) {
  const visitors = useVisitors(place);
  const line = useLiveLine();
  const me = visitors.find(({ id }) => id === line)?.person.id;
  const assistants = visitors.filter(({ assistant }) => assistant);
  const others = [
    ...new Map(
      visitors
        .filter(({ person, assistant }) => !assistant && person.id !== me)
        .map(({ person }) => [person.id, person]),
    ).values(),
  ];
  if (others.length === 0 && assistants.length === 0) {
    return null;
  }
  const rest = others.slice(SHOWN);
  return (
    <ul aria-label="Also here" className="flex items-center -space-x-1">
      {assistants.map(({ id, person, assistant }) => (
        <li key={id} className="mr-2.5 flex">
          {assistant && <AssistantFace id={id} assistant={assistant} owner={person.name} />}
        </li>
      ))}
      {others.slice(0, SHOWN).map(({ id, name, image }) => (
        <li key={id} title={name} className="flex rounded-full ring-2 ring-bg">
          <Avatar name={name} src={image} size="sm" />
        </li>
      ))}
      {rest.length > 0 && (
        <li
          title={rest.map(({ name }) => name).join(", ")}
          className="flex size-6 items-center justify-center rounded-full bg-border text-[10px] font-semibold ring-2 ring-bg"
        >
          +{rest.length}
        </li>
      )}
    </ul>
  );
}
