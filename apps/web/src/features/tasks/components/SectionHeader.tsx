import type { Section } from "@devidian/shared";
import { ChevronDown, GripVertical } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { inLowerHalf } from "../use-drag-and-drop.js";
import { SectionActions } from "./SectionActions.js";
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
      className="group/section mx-6"
    >
      <div className="relative flex h-14 w-fit max-w-full items-center gap-1 pl-2 md:sticky md:left-6">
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
          key={`${section.name}:${String(sections.fresh === section.id)}`}
          title={section.name}
          completed={false}
          label="Section name"
          autoFocus={sections.fresh === section.id}
          onRename={(name) => void sections.rename(section, name)}
          className="text-base font-semibold"
        />
        <SectionActions place={{ section, index, board: false }} onAddTask={onAddTask} />
      </div>
    </div>
  );
}
