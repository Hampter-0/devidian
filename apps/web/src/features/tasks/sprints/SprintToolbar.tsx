import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { FilterButton } from "../components/FilterButton.js";
import { SaveFailed } from "../components/SaveFailed.js";
import { TaskSearch } from "../components/TaskSearch.js";
import { ViewOptions } from "../components/ViewOptions.js";
import type { SprintView } from "./sprint-view.js";
import { SprintViewSwitch } from "./SprintViewSwitch.js";
import type { TaskView } from "../use-task-view.js";
import type { ViewChanges, ViewSettings } from "../view-settings.js";

interface SprintToolbarProps {
  view: TaskView;
  settings: ViewSettings;
  // No sprint is running, so it tells how to get one on the board.
  idle: boolean;
  onView: (view: SprintView) => void;
  onAdd: () => void;
  onCreate: () => void;
  onSettingsChange: (changes: ViewChanges) => void;
}

export function SprintToolbar(props: SprintToolbarProps) {
  const { view, settings, onAdd, onCreate, onSettingsChange } = props;
  const { viewFields, filterLabels } = view.context;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 md:px-10">
        <SprintViewSwitch view="planning" onChange={props.onView} />
        {view.canAdd && (
          <Button size="sm" onClick={onAdd}>
            <Plus />
            Add task
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={onCreate}>
          New sprint
        </Button>
        <div className="flex flex-wrap items-center gap-1 md:ml-auto">
          <FilterButton
            settings={settings}
            // The page already shows every sprint apart.
            options={{
              people: view.people,
              labels: filterLabels,
              projects: view.projects,
              sprints: [],
            }}
            myTasks={false}
            fields={viewFields}
            onChange={onSettingsChange}
          />
          <ViewOptions
            options={view.options}
            layout="sprints"
            myTasks={false}
            fields={viewFields}
          />
          <TaskSearch query={view.query} onChange={view.setQuery} />
        </div>
      </div>
      {props.idle && (
        <p className="px-6 pb-3 text-sm text-text-muted md:px-10">
          Drag tasks from the backlog into a sprint and start it. The board then shows its tasks.
        </p>
      )}
      {view.failed && <SaveFailed />}
    </>
  );
}
