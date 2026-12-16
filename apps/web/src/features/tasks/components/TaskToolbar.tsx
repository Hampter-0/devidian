import type { Label, TaskFilter } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { LabelFilterMenu } from "./LabelFilterMenu.js";
import { TaskFilterMenu } from "./TaskFilterMenu.js";

interface TaskToolbarProps {
  canAdd: boolean;
  failed: boolean;
  filter: TaskFilter;
  labels: Label[];
  labelFilter: string[];
  onAdd: () => void;
  onFilterChange: (filter: TaskFilter) => void;
  onLabelFilterChange: (labelIds: string[]) => void;
}

export function TaskToolbar(props: TaskToolbarProps) {
  const { canAdd, failed, filter, onAdd, onFilterChange } = props;
  return (
    <>
      <div className="flex items-center gap-2 px-6 pb-3 md:px-10">
        {canAdd && (
          <Button size="sm" onClick={onAdd}>
            <Plus />
            Add task
          </Button>
        )}
        <div className="ml-auto flex items-center gap-1">
          <LabelFilterMenu
            labels={props.labels}
            picked={props.labelFilter}
            onChange={props.onLabelFilterChange}
          />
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
