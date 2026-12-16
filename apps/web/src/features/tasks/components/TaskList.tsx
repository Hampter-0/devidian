import type { Person, Section, Task, TaskFilter } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { TaskListContext } from "../task-list-context.js";
import { groupTasks, positionsAt, type TaskGroup } from "../task-order.js";
import { useDragAndDrop } from "../use-drag-and-drop.js";
import { useSelection } from "../use-selection.js";
import { useTaskList } from "../use-task-list.js";
import { DropLine } from "./DropLine.js";
import { TaskDetails } from "./TaskDetails.js";
import { TaskFilterMenu } from "./TaskFilterMenu.js";
import { TaskGroupView } from "./TaskGroupView.js";
import { TaskListHeader } from "./TaskListHeader.js";
import { SelectionBar } from "./SelectionBar.js";

interface TaskListProps {
  projectKey: string;
  filter: TaskFilter;
  initialTasks: Task[];
  initialSections: Section[];
  people: Person[];
  openNumber: number | undefined;
  onFilterChange: (filter: TaskFilter) => void;
  onOpen: (number: number | undefined) => void;
}

// Where Add task puts the new line: the loose tasks at the top, or else the first section.
function firstGroup(groups: TaskGroup[]) {
  const [loose, first] = groups;
  if (loose?.tasks.length || !first) {
    return null;
  }
  return first.section?.id ?? null;
}

export function TaskList(props: TaskListProps) {
  const { projectKey, filter, people, openNumber, onFilterChange, onOpen } = props;
  const { tasks, sections, failed, actions } = useTaskList(
    projectKey,
    props.initialTasks,
    props.initialSections,
  );
  const [adding, setAdding] = useState<{ sectionId: string | null } | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const groups = groupTasks(tasks, sections.list);
  const sorted = groups.flatMap((group) => group.section ?? []);
  const selection = useSelection();
  const drag = useDragAndDrop({
    task: (moving, sectionId, index) => {
      const group = groups.find((item) => (item.section?.id ?? null) === sectionId);
      const positions = positionsAt(group?.tasks ?? [], moving, index);
      moving.forEach((task, at) => void actions.move(task, sectionId, positions[at] ?? at));
    },
    section: (section, index) => {
      const [position = 1] = positionsAt(sorted, [section], index);
      void sections.move(section, position);
    },
  });
  const open = tasks.find((task) => task.number === openNumber);
  const canAdd = filter !== "completed";

  function toggle(id: string) {
    setCollapsed((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      return [...current, id];
    });
  }

  function visible(group: TaskGroup) {
    if (group.section) {
      return true;
    }
    return group.tasks.length > 0 || sorted.length === 0 || adding?.sectionId === null;
  }

  const context = {
    projectKey,
    people,
    actions,
    sections,
    drag,
    selection,
    ordered: groups.flatMap((group) => group.tasks),
    openNumber,
    onOpen: (task: Task) => {
      onOpen(task.number);
    },
  };

  return (
    <TaskListContext.Provider value={context}>
      {/* On wide screens the list makes room for the panel instead of hiding under it. */}
      <div className={cn("-mt-4 pb-10", open && "lg:pr-[32rem]")}>
        <div className="flex items-center gap-2 px-6 pb-3 md:px-10">
          {canAdd && (
            <Button
              size="sm"
              onClick={() => {
                setAdding({ sectionId: firstGroup(groups) });
              }}
            >
              <Plus />
              Add task
            </Button>
          )}
          <div className="ml-auto">
            <TaskFilterMenu filter={filter} onChange={onFilterChange} />
          </div>
        </div>
        {failed && (
          <div className="px-6 pb-3 md:px-10">
            <Alert>Something went wrong. Reload the page and try again.</Alert>
          </div>
        )}
        <TaskListHeader />
        {groups.map((group, index) => {
          const id = group.section?.id ?? null;
          const sectionIndex = index - 1;
          return (
            visible(group) && (
              <div key={id ?? "loose"}>
                {drag.spot?.kind === "section" && drag.spot.index === sectionIndex && (
                  <div className="mx-6">
                    <DropLine />
                  </div>
                )}
                <TaskGroupView
                  group={group}
                  sectionIndex={sectionIndex}
                  collapsed={id !== null && collapsed.includes(id)}
                  canAdd={canAdd}
                  adding={canAdd && adding?.sectionId === id}
                  onToggle={() => {
                    toggle(id ?? "");
                  }}
                  onAddStart={() => {
                    setAdding({ sectionId: id });
                  }}
                  onAddDone={() => {
                    setAdding(null);
                  }}
                />
              </div>
            )
          );
        })}
        {drag.spot?.kind === "section" && drag.spot.index === sorted.length && (
          <div className="mx-6">
            <DropLine />
          </div>
        )}
        <div className="ml-6 pt-3">
          <Button variant="ghost" size="sm" onClick={() => void sections.add()}>
            <Plus />
            Add section
          </Button>
        </div>
      </div>
      <SelectionBar />
      {open && (
        <TaskDetails
          task={open}
          projectKey={projectKey}
          people={people}
          actions={actions}
          onClose={() => {
            onOpen(undefined);
          }}
        />
      )}
    </TaskListContext.Provider>
  );
}
