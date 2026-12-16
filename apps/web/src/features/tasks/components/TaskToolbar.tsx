import type { TaskFilter } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { TaskFilterMenu } from "./TaskFilterMenu.js";

interface TaskToolbarProps {
  canAdd: boolean;
  failed: boolean;
  filter: TaskFilter;
  onAdd: () => void;
  onFilterChange: (filter: TaskFilter) => void;
}

export function TaskToolbar({ canAdd, failed, filter, onAdd, onFilterChange }: TaskToolbarProps) {
  return (
    <>
      <div className="flex items-center gap-2 px-6 pb-3 md:px-10">
        {canAdd && (
          <Button size="sm" onClick={onAdd}>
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
    </>
  );
}
