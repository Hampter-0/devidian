import type { Person, SaveMeetingInput, Team } from "@devidian/shared";
import { Users } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Segments } from "../../../components/ui/Segments.js";

type Invitees = Pick<SaveMeetingInput, "everyone" | "personIds" | "teamIds">;

interface InviteesFieldProps {
  value: Invitees;
  people: Person[];
  // The teams of the project.
  teams: Team[];
  onChange: (changes: Partial<Invitees>) => void;
}

interface ChoiceProps {
  name: string;
  icon: ReactNode;
  checked: boolean;
  onToggle: () => void;
}

function Choice({ name, icon, checked, onToggle }: ChoiceProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-white/5">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="size-4 cursor-pointer accent-obsidian-500"
      />
      {icon}
      <span className="truncate">{name}</span>
    </label>
  );
}

function toggled(ids: string[], id: string) {
  if (ids.includes(id)) {
    return ids.filter((other) => other !== id);
  }
  return [...ids, id];
}

export function InviteesField({ value, people, teams, onChange }: InviteesFieldProps) {
  const { everyone, personIds, teamIds } = value;
  let shown: "everyone" | "some" = "some";
  if (everyone) {
    shown = "everyone";
  }
  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium">For</span>
      <div className="flex">
        <Segments
          label="For"
          value={shown}
          options={[
            { value: "everyone", label: "Everyone" },
            { value: "some", label: "People and teams" },
          ]}
          onChange={(next) => {
            onChange({ everyone: next === "everyone" });
          }}
        />
      </div>
      {!everyone && (
        <div
          role="group"
          aria-label="People and teams"
          className="max-h-52 space-y-0.5 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1.5"
        >
          {teams.map(({ id, name }) => (
            <Choice
              key={id}
              name={name}
              icon={<Users aria-hidden className="size-5 text-text-muted" />}
              checked={teamIds.includes(id)}
              onToggle={() => {
                onChange({ teamIds: toggled(teamIds, id) });
              }}
            />
          ))}
          {people.map(({ id, name, image }) => (
            <Choice
              key={id}
              name={name}
              icon={<Avatar name={name} src={image} size="sm" className="size-5 text-[9px]" />}
              checked={personIds.includes(id)}
              onToggle={() => {
                onChange({ personIds: toggled(personIds, id) });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
