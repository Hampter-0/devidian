import { Plus, ZoomIn } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { FilterButton } from "../components/FilterButton.js";
import { SaveFailed } from "../components/SaveFailed.js";
import { TaskSearch } from "../components/TaskSearch.js";
import type { TaskView } from "../use-task-view.js";
import type { ViewChanges, ViewSettings } from "../view-settings.js";
import { SprintBar } from "../sprints/SprintBar.js";
import { CalendarOptions } from "./CalendarOptions.js";
import { CalendarSteps } from "./CalendarSteps.js";
import type { CalendarPlace, Zoom } from "./use-calendar-place.js";

const ZOOMS: Record<Zoom, string> = { week: "Weeks", month: "Months" };

interface CalendarToolbarProps {
  view: TaskView;
  settings: ViewSettings;
  place: CalendarPlace;
  today: string;
  undated: number;
  undatedOpen: boolean;
  onUndated: () => void;
  onAdd: () => void;
  onSettingsChange: (changes: ViewChanges) => void;
}

export function CalendarToolbar(props: CalendarToolbarProps) {
  const { view, settings, place, today, undated, undatedOpen, onSettingsChange } = props;
  const { context, options } = view;
  const { myTasks, across, viewFields } = context;
  const { zoom } = options.calendar;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 md:px-10">
        {view.canAdd && (
          <Button size="sm" onClick={props.onAdd}>
            <Plus />
            Add task
          </Button>
        )}
        <CalendarSteps place={place} zoom={zoom} today={today} />
        <div className="flex flex-wrap items-center gap-1 md:ml-auto">
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={undatedOpen}
            className={cn(undatedOpen && "bg-panel-raised text-text")}
            onClick={props.onUndated}
          >
            No date ({undated})
          </Button>
          <DropdownMenu
            align="end"
            trigger={
              <Button variant="ghost" size="sm">
                <ZoomIn />
                {ZOOMS[zoom]}
              </Button>
            }
            items={(["week", "month"] as const).map((value) => ({
              label: ZOOMS[value],
              checked: value === zoom,
              onSelect: () => {
                place.changeZoom(value);
                options.setCalendar({ zoom: value });
              },
            }))}
          />
          <FilterButton
            settings={settings}
            options={{
              people: view.people,
              labels: context.filterLabels,
              projects: view.projects,
              sprints: view.sprints,
            }}
            myTasks={myTasks}
            across={across}
            fields={viewFields}
            onChange={onSettingsChange}
          />
          <CalendarOptions options={options} myTasks={myTasks} fields={viewFields} />
          <TaskSearch query={view.query} onChange={view.setQuery} />
        </div>
      </div>
      <SprintBar view={view} settings={settings} />
      {view.failed && <SaveFailed />}
    </>
  );
}
