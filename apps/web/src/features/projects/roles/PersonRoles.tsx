import type { ProjectPerson, ProjectRole } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { ChecklistPopover } from "../../../components/ui/ChecklistPopover.js";
import { ColorChip } from "../../../components/ui/ColorChip.js";

interface PersonRolesProps {
  person: ProjectPerson;
  roles: ProjectRole[];
  onChange: (roleIds: string[]) => void;
}

export function PersonRoles({ person, roles, onChange }: PersonRolesProps) {
  const given = roles.filter(({ id }) => person.roleIds.includes(id));
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <Avatar name={person.name} src={person.image} size="sm" />
      <span className="min-w-0 flex-1 truncate text-sm">{person.name}</span>
      <span className="flex min-w-0 flex-wrap justify-end gap-1">
        {given.map(({ id, name, color }) => (
          <ColorChip key={id} name={name} color={color} />
        ))}
      </span>
      <ChecklistPopover
        label={`Roles of ${person.name}`}
        options={roles.map(({ id, name, color }) => ({
          value: id,
          label: name,
          icon: (
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
          ),
        }))}
        picked={person.roleIds}
        onChange={onChange}
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Change roles of ${person.name}`}>
            <Plus />
          </Button>
        }
      />
    </li>
  );
}
