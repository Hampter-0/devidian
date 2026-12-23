import type { Sprint } from "@devidian/shared";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";

// The open sprints and the backlog to pick from in a menu.
export function sprintItems(
  sprints: Sprint[],
  onPick: (sprint: Sprint | null) => void,
  current?: string | null,
): DropdownMenuItem[] {
  const open = sprints.filter(({ state }) => state !== "completed");
  return [
    ...open.map((sprint) => ({
      id: sprint.id,
      label: sprint.name,
      checked: current === sprint.id,
      onSelect: () => {
        onPick(sprint);
      },
    })),
    {
      id: "backlog",
      label: "Backlog",
      checked: current === null,
      separated: open.length > 0,
      onSelect: () => {
        onPick(null);
      },
    },
  ];
}
