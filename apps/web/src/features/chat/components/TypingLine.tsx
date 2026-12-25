import type { Person } from "@devidian/shared";

function whoTypes(people: Person[]) {
  const names = [...new Map(people.map(({ id, name }) => [id, name])).values()];
  const [first = "", second = ""] = names;
  if (names.length === 0) {
    return "";
  }
  if (names.length === 1) {
    return `${first} is typing…`;
  }
  if (names.length === 2) {
    return `${first} and ${second} are typing…`;
  }
  return "Several people are typing…";
}

// Always takes its room, so nothing moves when someone starts.
export function TypingLine({ people }: { people: Person[] }) {
  return (
    <p aria-live="polite" className="h-5 truncate px-1 text-xs/5 text-text-muted">
      {whoTypes(people)}
    </p>
  );
}
