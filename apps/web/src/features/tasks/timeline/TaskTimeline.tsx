import { useMemo, useState } from "react";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { CalendarContext } from "../calendar/calendar-context.js";
import { colorOf, colorSource } from "../calendar/task-color.js";
import { useCalendarDrag } from "../calendar/use-calendar-drag.js";
import { GroupHeading } from "../components/GroupHeading.js";
import { TaskViewFrame } from "../components/TaskViewFrame.js";
import { LOOSE_ID } from "../folding.js";
import { firstAddTarget } from "../task-order.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { DependencyLines } from "./DependencyLines.js";
import { EmptyTimeline } from "./EmptyTimeline.js";
import { NewTimelineTask } from "./NewTimelineTask.js";
import { DAY_WIDTH, daysToShow, HEADING_HEIGHT, rowPlaces } from "./timeline-days.js";
import { TimelineHeader } from "./TimelineHeader.js";
import { NAMES, TimelineRow } from "./TimelineRow.js";
import { TimelineToolbar } from "./TimelineToolbar.js";
import { useTimelineScroll } from "./use-timeline-scroll.js";

const nothing = () => undefined;

// Weekends a little darker. The days start on a Monday, so it repeats every week.
function weekendStripes(dayWidth: number) {
  const [five, seven] = [`${String(5 * dayWidth)}px`, `${String(7 * dayWidth)}px`];
  return {
    backgroundImage: `linear-gradient(90deg, transparent ${five}, rgb(255 255 255 / 0.025) ${five})`,
    backgroundSize: `${seven} 100%`,
  };
}

// A project's tasks under each other, each as long as it takes, with what waits for what.
export function TaskTimeline(props: TaskViewProps) {
  const view = useTaskView({ ...props, layout: "timeline" });
  const { groups, context, canAdd, options } = view;
  const { actions, folding, myTasks, viewFields, looseName } = context;
  const today = todayIsoDate();
  const zoom = options.timelineZoom;
  const dayWidth = DAY_WIDTH[zoom];
  const tasks = groups.flatMap((group) => group.tasks);
  const range = daysToShow(tasks, today);
  const [from = today, until = today] = [range[0], range.at(-1)];
  // The same list as long as it covers the same days, so the header isn't drawn again every time.
  const days = useMemo(
    () => range,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only its ends say whether it changed
    [from, until],
  );
  const { box, onScroll, goToToday, move } = useTimelineScroll(from, dayWidth, today);
  const drag = useCalendarDrag((task, changes) => void actions.update(task, changes));
  const [adding, setAdding] = useState(false);
  const source = colorSource(options.calendar.color, myTasks, viewFields);

  const shown = groups
    .map(({ section, tasks: own }) => ({ id: section?.id ?? LOOSE_ID, section, tasks: own }))
    .filter((group) => group.section !== null || group.tasks.length > 0);
  const hasSections = shown.some(({ section }) => section !== null);
  const rows = rowPlaces(
    shown.map((group) => ({ tasks: group.tasks, folded: folding.isFolded(group.id) })),
    { adding, headings: hasSections },
  );
  const width = days.length * dayWidth;

  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <CalendarContext.Provider
        value={{
          today,
          weekends: true,
          spans: true,
          tasks,
          colorOf: (task) => colorOf(task, source, context.taskFields(task)),
          drag,
          canAdd,
          startAdding: nothing,
          stopAdding: nothing,
          add: () => Promise.resolve(),
        }}
      >
        <TimelineToolbar
          view={view}
          settings={props.settings}
          onAdd={() => {
            setAdding(true);
          }}
          onToday={goToToday}
          onMove={(direction) => {
            move(direction * Math.round(560 / dayWidth));
          }}
          onSettingsChange={props.onSettingsChange}
        />
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={box}
            onScroll={onScroll}
            role="region"
            aria-label="Timeline"
            tabIndex={0}
            className="relative min-h-0 flex-1 overflow-auto border-t border-border outline-none"
          >
            <div className="relative flex min-h-full w-max flex-col">
              <div className="sticky top-0 z-30 flex border-b border-border bg-bg">
                <div className={NAMES} />
                <TimelineHeader days={days} today={today} zoom={zoom} />
              </div>
              <div className="relative flex flex-1 flex-col">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-36 md:left-64"
                  style={{ width, ...weekendStripes(dayWidth) }}
                >
                  <div
                    className="absolute inset-y-0 w-px bg-obsidian-500"
                    style={{ left: (days.indexOf(today) + 0.5) * dayWidth }}
                  />
                </div>
                {adding && (
                  <NewTimelineTask
                    onAdd={(title) => actions.add(title, firstAddTarget(groups, myTasks))}
                    onDone={() => {
                      setAdding(false);
                    }}
                  />
                )}
                {shown.map((group) => (
                  <section key={group.id} aria-label={group.section?.name ?? looseName}>
                    {hasSections && (
                      <div className="flex" style={{ height: HEADING_HEIGHT }}>
                        <div className={NAMES}>
                          <GroupHeading
                            narrow
                            title={group.section?.name ?? looseName}
                            count={group.tasks.length}
                            collapsed={folding.isFolded(group.id)}
                            onToggle={() => {
                              folding.toggle(group.id);
                            }}
                          />
                        </div>
                      </div>
                    )}
                    {!folding.isFolded(group.id) && (
                      <div role="list">
                        {group.tasks.map((task) => (
                          <TimelineRow key={task.id} task={task} days={days} dayWidth={dayWidth} />
                        ))}
                      </div>
                    )}
                  </section>
                ))}
                <div className="flex min-h-10 flex-1">
                  <div className={NAMES} />
                </div>
                <div
                  className="pointer-events-none absolute inset-y-0 left-36 md:left-64"
                  style={{ width }}
                >
                  <DependencyLines rows={rows} days={days} dayWidth={dayWidth} />
                </div>
              </div>
            </div>
          </div>
          {tasks.length === 0 && !adding && (
            <EmptyTimeline hasTasks={view.tasks.length > 0 || props.settings.show !== "all"} />
          )}
        </div>
      </CalendarContext.Provider>
    </TaskViewFrame>
  );
}
