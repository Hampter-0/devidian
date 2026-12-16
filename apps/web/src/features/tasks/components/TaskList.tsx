import type { Person, Task, TaskFilter } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";
import { useTaskList } from "../use-task-list.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { TaskDetails } from "./TaskDetails.js";
import { TaskFilterMenu } from "./TaskFilterMenu.js";
import { TaskListHeader } from "./TaskListHeader.js";
import { TaskRow } from "./TaskRow.js";

interface TaskListProps {
  projectKey: string;
  filter: TaskFilter;
  initialTasks: Task[];
  people: Person[];
  openNumber: number | undefined;
  onFilterChange: (filter: TaskFilter) => void;
  onOpen: (number: number | undefined) => void;
}

export function TaskList({
  projectKey,
  filter,
  initialTasks,
  people,
  openNumber,
  onFilterChange,
  onOpen,
}: TaskListProps) {
  const { tasks, failed, actions } = useTaskList(projectKey, initialTasks);
  const open = tasks.find((task) => task.number === openNumber);
  const [adding, setAdding] = useState(false);
  const canAdd = filter !== "completed";

  return (
    // On wide screens the list makes room for the panel instead of hiding under it.
    <div className={cn("-mt-4", open && "lg:pr-[32rem]")}>
      <div className="flex items-center gap-2 px-6 pb-3 md:px-10">
        {canAdd && (
          <Button
            size="sm"
            onClick={() => {
              setAdding(true);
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
      <ul aria-label="Tasks" className="border-t border-border">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            projectKey={projectKey}
            people={people}
            selected={task === open}
            actions={actions}
            onOpen={(target) => {
              onOpen(target.number);
            }}
          />
        ))}
        {adding && (
          <AddTaskRow
            onAdd={actions.add}
            onDone={() => {
              setAdding(false);
            }}
          />
        )}
      </ul>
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
    </div>
  );
}
