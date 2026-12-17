import type { Section } from "@devidian/shared";
import { MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { useTaskListContext } from "../task-list-context.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface BoardColumnHeaderProps {
  section: Section | null;
  count: number;
  onAddTask: () => void;
}

function SectionName({ section }: { section: Section | null }) {
  const { sections, looseName } = useTaskListContext();
  if (!section) {
    return <h2 className="px-1.5 text-sm font-semibold">{looseName}</h2>;
  }
  return (
    <TaskTitleInput
      key={section.name}
      title={section.name}
      completed={false}
      label="Section name"
      autoFocus={sections.fresh === section.id}
      onRename={(name) => void sections.rename(section, name)}
      className="text-sm font-semibold"
    />
  );
}

export function BoardColumnHeader({ section, count, onAddTask }: BoardColumnHeaderProps) {
  const { sections, drag, looseName } = useTaskListContext();
  const name = section?.name ?? looseName;

  return (
    <div
      draggable={section !== null}
      onDragStart={(event) => {
        if (section) {
          drag.start(event, { kind: "section", section }, event.currentTarget.parentElement);
        }
      }}
      onDragEnd={drag.end}
      className="group/column flex h-11 items-center gap-1 pr-1.5 pl-1.5"
    >
      <SectionName section={section} />
      <span className="text-sm text-text-muted tabular-nums">{count}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Add task to ${name}`}
        className="ml-auto size-7 md:opacity-0 md:group-hover/column:opacity-100"
        onClick={onAddTask}
      >
        <Plus />
      </Button>
      {section && (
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
              aria-label={`Actions for section ${name}`}
              className="size-7 md:opacity-0 md:group-hover/column:opacity-100"
            >
              <MoreHorizontal />
            </Button>
          }
        />
      )}
    </div>
  );
}
