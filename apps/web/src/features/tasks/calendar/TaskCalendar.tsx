import { useState } from "react";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { TaskViewFrame } from "../components/TaskViewFrame.js";
import { weekStart } from "../task-dates.js";
import { firstAddTarget } from "../task-order.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { CalendarContext } from "./calendar-context.js";
import { spanOf } from "./calendar-dates.js";
import { monthOf } from "./calendar-days.js";
import { CalendarToolbar } from "./CalendarToolbar.js";
import { MonthGrid } from "./MonthGrid.js";
import { colorOf, colorSource, marksOf } from "./task-color.js";
import { UndatedPanel } from "./UndatedPanel.js";
import { useCalendarDrag } from "./use-calendar-drag.js";
import { useCalendarPlace } from "./use-calendar-place.js";
import { WeekGrid } from "./WeekGrid.js";

// A project's tasks or your own on the days they are due.
export function TaskCalendar(props: TaskViewProps) {
  const view = useTaskView({ ...props, layout: "calendar" });
  const { groups, context, canAdd, open, close } = view;
  const { actions, myTasks, viewFields } = context;
  const { zoom, weekends, spans, color } = view.options.calendar;
  const today = todayIsoDate();
  const place = useCalendarPlace(today, zoom);
  const [addingOn, setAddingOn] = useState<string>();
  const [undatedOpen, setUndatedOpen] = useState(false);
  // An open task takes the panel's place.
  const undatedShown = undatedOpen && !open;
  const drag = useCalendarDrag((task, changes) => void actions.update(task, changes));

  const source = colorSource(color, myTasks, viewFields);
  const undated = groups.map((group) => ({
    ...group,
    tasks: group.tasks.filter((task) => !spanOf(task)),
  }));

  // Today when it is in sight, else the first day that is.
  function dayToAddOn() {
    if (zoom === "week") {
      return [today, place.week].find((day) => weekStart(day) === place.week);
    }
    return [today, place.month].find((day) => monthOf(day) === place.month);
  }

  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <CalendarContext.Provider
        value={{
          today,
          weekends,
          spans,
          tasks: groups.flatMap((group) => group.tasks),
          colorOf: (task) => colorOf(task, source, context.taskFields(task)),
          marksOf: (task) => marksOf(task, source, context.taskFields(task)),
          drag,
          canAdd,
          addingOn,
          startAdding: setAddingOn,
          stopAdding: () => {
            setAddingOn(undefined);
          },
          add: (title, day) =>
            actions.add(title, firstAddTarget(groups, myTasks), { dueDate: day }),
        }}
      >
        <CalendarToolbar
          view={view}
          settings={props.settings}
          place={place}
          today={today}
          undated={undated.flatMap(({ tasks }) => tasks).length}
          undatedOpen={undatedShown}
          onUndated={() => {
            setUndatedOpen(!undatedShown);
            if (open) {
              close();
            }
          }}
          onAdd={() => {
            setAddingOn(dayToAddOn());
          }}
          onSettingsChange={props.onSettingsChange}
        />
        <div className="relative flex min-h-0 flex-1 border-t border-border">
          {zoom === "month" && (
            <MonthGrid
              key={place.top.turn}
              start={place.top.week}
              month={place.month}
              onMonth={place.setMonth}
            />
          )}
          {zoom === "week" && <WeekGrid monday={place.week} />}
          {undatedShown && (
            <UndatedPanel
              groups={undated}
              onGoTo={place.goTo}
              onClose={() => {
                setUndatedOpen(false);
              }}
            />
          )}
        </div>
      </CalendarContext.Provider>
    </TaskViewFrame>
  );
}
