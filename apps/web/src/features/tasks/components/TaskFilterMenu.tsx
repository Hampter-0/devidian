import type { TaskFilter } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";

const labels: Record<TaskFilter, string> = {
  incomplete: "Incomplete tasks",
  completed: "Completed tasks",
  all: "All tasks",
};

interface TaskFilterMenuProps {
  filter: TaskFilter;
  onChange: (filter: TaskFilter) => void;
}

export function TaskFilterMenu({ filter, onChange }: TaskFilterMenuProps) {
  const filters: TaskFilter[] = ["all", "incomplete", "completed"];

  return (
    <DropdownMenu
      align="end"
      trigger={
        <Button variant="ghost">
          {labels[filter]}
          <ChevronDown />
        </Button>
      }
      items={filters.map((value) => ({
        label: labels[value],
        onSelect: () => {
          onChange(value);
        },
      }))}
    />
  );
}
