import type { StoredMeeting } from "./meeting-rows.js";

export interface ProjectPerson {
  id: string;
  name: string;
  image: string | null;
  // The teams of theirs that are in the project.
  teamIds: string[];
}

// Everyone it is for, of who can see the project now.
export function invited(
  { everyone, personIds, teamIds }: Pick<StoredMeeting, "everyone" | "personIds" | "teamIds">,
  people: ProjectPerson[],
) {
  return people.filter(
    (person) =>
      everyone ||
      personIds.includes(person.id) ||
      person.teamIds.some((teamId) => teamIds.includes(teamId)),
  );
}
