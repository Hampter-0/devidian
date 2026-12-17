import { Plus } from "lucide-react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import type { TaskView } from "../use-task-view.js";
import type { ViewChanges, ViewSettings } from "../view-settings.js";
import { FilterButton } from "./FilterButton.js";
import { GroupMenu } from "./GroupMenu.js";
import { SortMenu } from "./SortMenu.js";
import { TaskSearch } from "./TaskSearch.js";
import { ViewOptions } from "./ViewOptions.js";

interface TaskToolbarProps {
  view: TaskView;
  settings: ViewSettings;
  // The board shows its sections as columns, so it has no grouping or column options.
  list: boolean;
  onAdd: () => void;
  onSettingsChange: (changes: ViewChanges) => void;
}

export function TaskToolbar({ view, settings, list, onAdd, onSettingsChange }: TaskToolbarProps) {
  const { context } = view;
  const myTasks = context.myTasks !== undefined;
  const filterOptions = {
    people: view.people,
    labels: context.filterLabels,
    projects: view.projects,
  };
  const menus = { settings, myTasks, fields: context.viewFields, onChange: onSettingsChange };
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 md:px-10">
        {view.canAdd && (
          <Button size="sm" onClick={onAdd}>
            <Plus />
            Add task
          </Button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <FilterButton
            settings={settings}
            options={filterOptions}
            myTasks={myTasks}
            fields={context.viewFields}
            onChange={onSettingsChange}
          />
          <SortMenu {...menus} />
          {list && <GroupMenu {...menus} />}
          {list && (
            <ViewOptions options={view.options} myTasks={myTasks} fields={context.viewFields} />
          )}
          <TaskSearch query={view.query} onChange={view.setQuery} />
        </div>
      </div>
      {view.failed && (
        <div className="px-6 pb-3 md:px-10">
          <Alert>Something went wrong. Reload the page and try again.</Alert>
        </div>
      )}
    </>
  );
}
