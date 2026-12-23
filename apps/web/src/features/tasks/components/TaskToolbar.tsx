import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { SprintBar } from "../sprints/SprintBar.js";
import type { Layout } from "../task-view-helpers.js";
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
  layout: Layout;
  onAdd: () => void;
  onSettingsChange: (changes: ViewChanges) => void;
}

export function TaskToolbar(props: TaskToolbarProps) {
  const { view, settings, layout, onAdd, onSettingsChange } = props;
  const { context } = view;
  const myTasks = context.myTasks;
  const filterOptions = {
    people: view.people,
    labels: context.filterLabels,
    projects: view.projects,
    sprints: view.sprints,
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
            layout={layout}
            myTasks={myTasks}
            fields={context.viewFields}
          />
          <TaskSearch query={view.query} onChange={view.setQuery} />
        </div>
      </div>
      <SprintBar view={view} settings={settings} />
      {view.failed && <SaveFailed />}
    </>
  );
}
