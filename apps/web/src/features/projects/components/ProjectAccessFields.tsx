import type { Member, Team } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { CheckboxList } from "../../../components/ui/CheckboxList.js";

interface ProjectAccessFieldsProps {
  teams: Team[];
  people: Member[];
  teamIds?: string[];
  memberIds?: string[];
}

export function ProjectAccessFields({
  teams,
  people,
  teamIds,
  memberIds,
}: ProjectAccessFieldsProps) {
  const personOptions = people.map((person) => ({
    value: person.id,
    label: person.name,
    description: person.email,
    icon: <Avatar name={person.name} src={person.image} size="sm" />,
  }));
  const teamOptions = teams.map((team) => ({ value: team.id, label: team.name }));

  return (
    <>
      {teams.length > 0 && (
        <CheckboxList label="Teams" name="teamIds" options={teamOptions} defaultValues={teamIds} />
      )}
      {people.length > 0 && (
        <CheckboxList
          label="People"
          name="memberIds"
          options={personOptions}
          defaultValues={memberIds}
          hint="Pick no one else to keep the project private."
        />
      )}
    </>
  );
}
