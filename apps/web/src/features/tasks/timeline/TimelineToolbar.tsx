import { ChevronLeft, ChevronRight, Palette, Plus, ZoomIn } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { colorChoices, colorSource } from "../calendar/task-color.js";
import { FilterButton } from "../components/FilterButton.js";
import { SaveFailed } from "../components/SaveFailed.js";
import { TaskSearch } from "../components/TaskSearch.js";
import { SprintBar } from "../sprints/SprintBar.js";
import { TIMELINE_ZOOMS, type TimelineZoom } from "../use-list-options.js";
import type { TaskView } from "../use-task-view.js";
import type { ViewChanges, ViewSettings } from "../view-settings.js";

const ZOOMS: Record<TimelineZoom, string> = {
  weeks: "Weeks",
  months: "Months",
  quarters: "Quarters",
};

interface TimelineToolbarProps {
  view: TaskView;
  settings: ViewSettings;
  onAdd: () => void;
  onToday: () => void;
  // Back or on by about a screen.
  onMove: (direction: 1 | -1) => void;
  onSettingsChange: (changes: ViewChanges) => void;
}

export function TimelineToolbar(props: TimelineToolbarProps) {
  const { view, settings, onAdd, onToday, onMove, onSettingsChange } = props;
  const { context, options } = view;
  const { myTasks, viewFields } = context;
  const color = colorSource(options.calendar.color, myTasks, viewFields);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 md:px-10">
        {view.canAdd && (
          <Button size="sm" className="max-md:hidden" onClick={onAdd}>
            <Plus />
            Add task
          </Button>
        )}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Earlier"
            onClick={() => {
              onMove(-1);
            }}
          >
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="sm" onClick={onToday}>
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Later"
            onClick={() => {
              onMove(1);
            }}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-1 md:ml-auto">
          <DropdownMenu
            align="end"
            trigger={
              <Button variant="ghost" size="sm">
                <ZoomIn />
                {ZOOMS[options.timelineZoom]}
              </Button>
            }
            items={TIMELINE_ZOOMS.map((zoom) => ({
              label: ZOOMS[zoom],
              checked: zoom === options.timelineZoom,
              onSelect: () => {
                options.setTimelineZoom(zoom);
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
            fields={viewFields}
            onChange={onSettingsChange}
          />
          <DropdownMenu
            align="end"
            trigger={
              <Button variant="ghost" size="sm">
                <Palette />
                Colour
              </Button>
            }
            items={colorChoices(myTasks, viewFields).map(({ value, label }) => ({
              id: value,
              label,
              checked: value === color,
              onSelect: () => {
                options.setCalendar({ color: value });
              },
            }))}
          />
          <TaskSearch query={view.query} onChange={view.setQuery} />
        </div>
      </div>
      <SprintBar view={view} settings={settings} />
      {view.failed && <SaveFailed />}
    </>
  );
}
