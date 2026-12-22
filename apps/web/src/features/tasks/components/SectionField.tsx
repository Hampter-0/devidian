import type { Task } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { sectionItems } from "./task-menu.js";

// Where the task is in My tasks, beside its assignee.
export function SectionField({ task }: { task: Task }) {
  const { actions, sections, looseName } = useTaskListContext();
  const current = sections.list.find((section) => section.id === task.sectionId);
  if (sections.list.length === 0) {
    return null;
  }

  return (
    <DropdownMenu
      items={sectionItems(task, sections.list, actions, looseName)}
      trigger={
        <Button
          variant="ghost"
          size="sm"
          className="min-w-0 shrink px-2"
          aria-label="Section in My tasks"
        >
          <span className="truncate">{current?.name ?? looseName}</span>
          <ChevronDown />
        </Button>
      }
    />
  );
}
