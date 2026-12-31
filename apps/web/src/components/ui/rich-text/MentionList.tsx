import { EVERYONE, type Person } from "@devidian/shared";
import { CircleCheck, FileText, Users } from "lucide-react";
import { Avatar } from "../Avatar.js";
import type { FoundMention } from "./mention-context.js";
import { MentionOption } from "./MentionOption.js";

interface MentionListProps {
  people: Person[];
  // Tasks before notes.
  found: FoundMention[];
  active: number;
  onPick: (person: Person) => void;
  onPickFound: (found: FoundMention) => void;
}

const ICONS = {
  task: <CircleCheck className="size-4 shrink-0 text-text-muted" />,
  note: <FileText className="size-4 shrink-0 text-text-muted" />,
};
const GROUPS = [
  { kind: "task", title: "Tasks" },
  { kind: "note", title: "Notes" },
] as const;

function Heading({ children }: { children: string }) {
  return (
    <li role="presentation" className="px-2 pt-1.5 pb-1 text-xs font-medium text-text-muted">
      {children}
    </li>
  );
}

function PersonOption({ person }: { person: Person }) {
  if (person.id === EVERYONE.id) {
    return (
      <>
        <span className="flex size-6 shrink-0 items-center justify-center text-text-muted">
          <Users aria-hidden className="size-4" />
        </span>
        <span>{person.name}</span>
        <span className="truncate text-xs text-text-muted">All in this chat</span>
      </>
    );
  }
  return (
    <>
      <span aria-hidden className="flex">
        <Avatar name={person.name} src={person.image} size="sm" />
      </span>
      <span className="truncate">{person.name}</span>
    </>
  );
}

// The people, tasks and notes an @ can turn into; the text field keeps the focus.
export function MentionList(props: MentionListProps) {
  const { people, found, active, onPick, onPickFound } = props;
  const chosen = found[active - people.length];
  return (
    <ul role="listbox" aria-label="Mention" className="max-h-80 overflow-y-auto p-1">
      {people.length > 0 && found.length > 0 && <Heading>People</Heading>}
      {people.map((person, index) => (
        <MentionOption
          key={person.id}
          active={index === active}
          onPick={() => {
            onPick(person);
          }}
        >
          <PersonOption person={person} />
        </MentionOption>
      ))}
      {GROUPS.map(({ kind, title }) => {
        const items = found.filter((item) => item.kind === kind);
        return [
          items.length > 0 && <Heading key={kind}>{title}</Heading>,
          ...items.map((item) => (
            <MentionOption
              key={item.id}
              active={item === chosen}
              onPick={() => {
                onPickFound(item);
              }}
            >
              {ICONS[kind]}
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.label}</span>
                <span className="block truncate text-xs text-text-muted">
                  {[item.reference, item.detail].filter(Boolean).join(" - ")}
                </span>
              </span>
            </MentionOption>
          )),
        ];
      })}
    </ul>
  );
}
