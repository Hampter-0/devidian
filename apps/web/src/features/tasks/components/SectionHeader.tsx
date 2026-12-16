import type { Section } from "@devidian/shared";
import { ChevronDown, GripVertical, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { inLowerHalf } from "../use-drag-and-drop.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface SectionHeaderProps {
  section: Section;
  index: number;
  collapsed: boolean;
  onToggle: () => void;
  onAddTask: () => void;
}

function toggleLabel(collapsed: boolean, name: string) {
  if (collapsed) {
    return `Expand ${name}`;
  }
  return `Collapse ${name}`;
}

export function SectionHeader({
  section,
  index,
  collapsed,
  onToggle,
  onAddTask,
}: SectionHeaderProps) {
  const { sections, drag } = useTaskListContext();

  return (
    <div
      onDragOver={(event) => {
        if (drag.dragging?.kind === "task") {
          drag.over(event, { kind: "task", sectionId: section.id, index: 0 });
          return;
        }
        drag.over(event, { kind: "section", index: index + Number(inLowerHalf(event)) });
      }}
      onDrop={drag.drop}
      className="group/section relative mx-6 flex h-11 items-center gap-1 pr-2 pl-2"
    >
      <span
        draggable
        aria-hidden
        onDragStart={(event) => {
          drag.start(event, { kind: "section", section }, event.currentTarget.parentElement);
        }}
        onDragEnd={drag.end}
        className="absolute inset-y-0 -left-6 hidden w-6 cursor-grab items-center justify-center text-text-muted opacity-0 md:flex group-hover/section:opacity-100"
      >
        <GripVertical className="size-4" />
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={toggleLabel(collapsed, section.name)}
        aria-expanded={!collapsed}
        className="size-6"
        onClick={onToggle}
      >
        <ChevronDown className={cn("transition-transform", collapsed && "-rotate-90")} />
      </Button>
      <TaskTitleInput
        key={section.name}
        title={section.name}
        completed={false}
        label="Section name"
        autoFocus={sections.fresh === section.id}
        onRename={(name) => void sections.rename(section, name)}
        className="text-base font-semibold"
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Add task to ${section.name}`}
        className="size-7 md:opacity-0 md:group-hover/section:opacity-100"
        onClick={onAddTask}
      >
        <Plus />
      </Button>
      <DropdownMenu
        align="end"
        items={[
          {
            label: "Delete section",
            icon: <Trash2 />,
            danger: true,
            onSelect: () => void sections.remove(section),
          },
        ]}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for section ${section.name}`}
            className="size-7 md:opacity-0 md:group-hover/section:opacity-100"
          >
            <MoreHorizontal />
          </Button>
        }
      />
    </div>
  );
}
