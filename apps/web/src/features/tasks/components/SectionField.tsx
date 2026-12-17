import type { Task } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { sectionItems } from "./task-menu.js";

export function SectionField({ task }: { task: Task }) {
  const { actions, sections, looseName } = useTaskListContext();
  const current = sections.list.find((section) => section.id === task.sectionId);
  if (sections.list.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-4">
      <span className="w-28 shrink-0 text-sm text-text-muted">Section</span>
      <DropdownMenu
        items={sectionItems(task, sections.list, actions, looseName)}
        trigger={
          <Button variant="ghost" size="sm" className="-ml-2.5">
            {current?.name ?? looseName}
            <ChevronDown />
          </Button>
        }
      />
    </div>
  );
}
