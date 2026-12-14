import type { Team } from "@devidian/shared";
import { CheckboxList } from "../../../components/ui/CheckboxList.js";

export function TeamPicker({ teams }: { teams: Team[] }) {
  if (teams.length === 0) {
    return null;
  }
  return (
    <CheckboxList
      label="Teams"
      name="teamIds"
      options={teams.map((team) => ({ value: team.id, label: team.name }))}
    />
  );
}
