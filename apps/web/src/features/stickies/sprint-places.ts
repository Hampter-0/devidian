import type { Sprint } from "@devidian/shared";

// The sprints of the project, and how to make another one.
export interface SprintPlaces {
  list: Sprint[];
  // Gives its id.
  create: () => Promise<string>;
}

export const BACKLOG = "backlog";
export const NEW_SPRINT = "new";

// Where new tasks can go, with the next sprint first.
export function placesFor(sprints: Sprint[]) {
  const planned = sprints.filter(({ state }) => state === "planned");
  const active = sprints.filter(({ state }) => state === "active");
  const [next, ...later] = planned;
  const options = [
    ...[next].flatMap((one) => (one && [{ value: one.id, label: `${one.name} (next)` }]) ?? []),
    ...active.map(({ id, name }) => ({ value: id, label: `${name} (now)` })),
    ...later.map(({ id, name }) => ({ value: id, label: name })),
  ];
  if (!next) {
    options.unshift({ value: NEW_SPRINT, label: "A new sprint" });
  }
  return [...options, { value: BACKLOG, label: "Backlog" }];
}
