import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import type { TaskView } from "../use-task-view.js";
import type { ViewChanges, ViewSettings } from "../view-settings.js";
import { FilterButton } from "./FilterButton.js";
import { GroupMenu } from "./GroupMenu.js";
import { SortMenu } from "./SortMenu.js";
import { TaskSearch } from "./TaskSearch.js";
import { SaveFailed } from "./SaveFailed.js";
import { ViewOptions } from "./ViewOptions.js";

interface TaskToolbarProps {
  view: TaskView;
  settings: ViewSettings;
  // The board's options choose what its cards show.
  board?: boolean;
  onAdd: () => void;
  onSettingsChange: (changes: ViewChanges) => void;
}

export function TaskToolbar(props: TaskToolbarProps) {
  const { view, settings, board = false, onAdd, onSettingsChange } = props;
  const { context } = view;
  const myTasks = context.myTasks;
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
          <GroupMenu {...menus} />
          <ViewOptions
            options={view.options}
            board={board}
            myTasks={myTasks}
            fields={context.viewFields}
          />
          <TaskSearch query={view.query} onChange={view.setQuery} />
        </div>
      </div>
      {view.failed && <SaveFailed />}
    </>
  );
}
