import type { Section } from "@devidian/shared";
import { LOOSE_ID } from "../folding.js";
import { useTaskListContext } from "../task-list-context.js";
import { ColumnHeader } from "./ColumnHeader.js";
import { SectionActions } from "./SectionActions.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface BoardColumnHeaderProps {
  section: Section | null;
  index: number;
  count: number;
  onAddTask: () => void;
}

function SectionName({ section }: { section: Section | null }) {
  const { sections, looseName } = useTaskListContext();
  if (!section) {
    return <h2 className="min-w-0 truncate text-base font-medium">{looseName}</h2>;
  }
  const fresh = sections.fresh === section.id;
  return (
    <TaskTitleInput
      key={`${section.name}:${String(fresh)}`}
      title={section.name}
      completed={false}
      label="Section name"
      autoFocus={fresh}
      onRename={(name) => void sections.rename(section, name)}
      className="-mx-1.5 text-base font-medium"
    />
  );
}

export function BoardColumnHeader({ section, index, count, onAddTask }: BoardColumnHeaderProps) {
  const { drag, looseName } = useTaskListContext();

  return (
    <ColumnHeader
      columnId={section?.id ?? LOOSE_ID}
      name={section?.name ?? looseName}
      count={count}
      heading={<SectionName section={section} />}
      draggable={section !== null}
      onDragStart={(event) => {
        if (section) {
          drag.start(event, { kind: "section", section }, event.currentTarget.parentElement);
        }
      }}
      onDragEnd={drag.end}
    >
      <SectionActions place={{ section, index, board: true }} onAddTask={onAddTask} />
    </ColumnHeader>
  );
}
