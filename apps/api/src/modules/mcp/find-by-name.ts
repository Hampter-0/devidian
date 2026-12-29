import { ToolProblem } from "./tool-problem.js";

const NAMES_SHOWN = 50;

interface Named {
  id: string;
  name: string;
}

function namesOf(list: Named[]) {
  if (list.length === 0) {
    return "There are none.";
  }
  const names = list.slice(0, NAMES_SHOWN).map(({ name }) => `"${name}"`);
  return `There is: ${names.join(", ")}.`;
}

// Finds something by its id, its name, or the first words of its name.
export function findByName<T extends Named>(list: T[], wanted: string, what: string): T {
  const lower = wanted.trim().toLowerCase();
  const exact = list.filter(({ id, name }) => id === wanted || name.toLowerCase() === lower);
  const starting = list.filter(({ name }) => name.toLowerCase().startsWith(`${lower} `));
  for (const matches of [exact, starting]) {
    const [first, second] = matches;
    if (first && second) {
      const ids = matches.map(({ id, name }) => `${name} (${id})`).join(", ");
      throw new ToolProblem(`More than one ${what} is called "${wanted}": ${ids}. Use the id.`);
    }
    if (first) {
      return first;
    }
  }
  throw new ToolProblem(`No ${what} called "${wanted}". ${namesOf(list)}`);
}
