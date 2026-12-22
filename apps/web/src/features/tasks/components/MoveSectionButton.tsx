import { taskRef, type Task } from "@devidian/shared";
import { ArrowUpDown } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { sectionItems } from "./task-menu.js";

// Moves a task to another section without dragging it there.
export function MoveSectionButton({ task }: { task: Task }) {
  const { sections, actions, looseName } = useTaskListContext();
  if (sections.list.length === 0) {
    return null;
  }
  return (
    <DropdownMenu
      align="end"
      header={<span className="text-xs text-text-muted">Move to section</span>}
      items={sectionItems(task, sections.list, actions, looseName)}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Move ${taskRef(task.projectKey, task.number)} to another section`}
          title="Move to section"
          className="size-7 transition-none"
        >
          <ArrowUpDown />
        </Button>
      }
    />
  );
}
