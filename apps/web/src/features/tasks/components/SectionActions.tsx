import { MoreHorizontal, Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { sectionMenu, type SectionPlace } from "./section-menu.js";

// Shows with the pointer on the heading; touch screens always show it.
export const ON_HEADING =
  "size-7 md:opacity-0 md:group-hover/section:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100";

interface SectionActionsProps {
  place: SectionPlace;
  onAddTask: () => void;
}

// The buttons after a section's name: add a task, and the menu.
export function SectionActions({ place, onAddTask }: SectionActionsProps) {
  const context = useTaskListContext();
  const name = place.section?.name ?? context.looseName;
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Add task to ${name}`}
        title="Add task"
        className={ON_HEADING}
        onClick={onAddTask}
      >
        <Plus />
      </Button>
      <DropdownMenu
        items={sectionMenu(place, context)}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for section ${name}`}
            title="More actions"
            className={cn(ON_HEADING, "data-[state=open]:bg-border/70")}
          >
            <MoreHorizontal />
          </Button>
        }
      />
    </>
  );
}
