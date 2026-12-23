import type { Member, Person } from "@devidian/shared";

// The members with these ids, or all of them, as the people a note can name.
export function peopleOf(members: Member[], ids?: string[]): Person[] {
  return members
    .filter(({ id, role }) => role !== "guest" && (ids?.includes(id) ?? true))
    .map(({ id, name, image }) => ({ id, name, image }));
}
