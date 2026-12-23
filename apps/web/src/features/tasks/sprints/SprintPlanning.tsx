import type { Sprint } from "@devidian/shared";
import { useState } from "react";
import { GroupHeading } from "../components/GroupHeading.js";
import { listWidthOf } from "../components/task-columns.js";
import { TaskListHeader } from "../components/TaskListHeader.js";
import { TaskRows } from "../components/TaskRows.js";
import { TaskViewFrame } from "../components/TaskViewFrame.js";
import { foldingOf } from "../folding.js";
import { positionsAt } from "../task-order.js";
import type { TaskListContextValue } from "../task-list-context.js";
import { useTaskDrag } from "../use-task-drag.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { groupBySprint, plannable, totalsOf, type SprintGroup } from "./sprint-groups.js";
import type { SprintView } from "./sprint-view.js";
import { SprintDialogs, type OpenSprintDialog } from "./SprintDialogs.js";
import { SprintHeading } from "./SprintHeading.js";
import { SprintToolbar } from "./SprintToolbar.js";
import { useSprints } from "./use-sprints.js";

const BACKLOG = "backlog";

const idOf = ({ sprint }: SprintGroup) => sprint?.id ?? null;

function emptyText({ sprint }: SprintGroup) {
  if (sprint?.state === "completed") {
    return "No tasks were done in this sprint.";
  }
  if (sprint) {
    return "Drag tasks here to plan this sprint.";
  }
  return "The backlog is empty.";
}

interface SprintPlanningProps extends TaskViewProps {
  initialSprints: Sprint[];
  onView: (view: SprintView) => void;
}

// The project's sprints and its backlog under each other, to plan by dragging tasks between them.
export function SprintPlanning({ initialSprints, onView, ...props }: SprintPlanningProps) {
  const { projectKey, settings } = props;
  const view = useTaskView({ ...props, layout: "sprints" });
  const { list, options, canAdd } = view;
  const { actions } = list;
  const sprints = useSprints(projectKey, initialSprints, list.refresh, onView);
  const [openedAt] = useState(() => new Date().toISOString());
  const [adding, setAdding] = useState<string>();
  const [dialog, setDialog] = useState<OpenSprintDialog>();
  // Completed sprints start folded.
  const [unfolded, setUnfolded] = useState<string[]>([]);

  const own = plannable(list.tasks, projectKey);
  const shown = plannable(
    view.groups.flatMap(({ tasks }) => tasks),
    projectKey,
  );
  const rules = { show: settings.show, openedAt };
  const groups = groupBySprint(shown, sprints.list, rules);
  const isOver = ({ sprint }: SprintGroup) => sprint?.state === "completed";
  const open = groups.filter((group) => !isOver(group));
  const completed = groups.filter(isOver);
  const running = sprints.list.some(({ state }) => state === "active");

  const drag = useTaskDrag({
    tasks: list.tasks,
    groups: view.groups,
    sorted: view.sorted,
    byParent: view.context.subtasks,
    list,
    subtaskRows: view.context.subtaskRows,
    onMove: (moving, sprintId, index) => {
      const group = groups.find((item) => idOf(item) === sprintId);
      const positions = positionsAt(group?.tasks ?? [], moving, index);
      moving
        .filter((task) => task.projectKey === projectKey)
        .forEach(
          (task, at) => void actions.setSprint(task, group?.sprint ?? null, positions[at] ?? at),
        );
    },
  });
  const folding = foldingOf(
    options,
    open.map((group) => idOf(group) ?? BACKLOG),
  );
  const context: TaskListContextValue = {
    ...view.context,
    drag,
    folding,
    placeOf: (task) => task.sprint?.id ?? null,
    ordered: groups.flatMap(({ tasks }) => tasks),
    sprints: sprints.list,
  };
  const width = listWidthOf(context.columns);

  function startAdding(id: string) {
    folding.open(id);
    setAdding(id);
  }

  function isFolded(group: SprintGroup, id: string) {
    if (isOver(group)) {
      return !unfolded.includes(id);
    }
    return folding.isFolded(id);
  }

  function toggle(group: SprintGroup, id: string) {
    if (!isOver(group)) {
      folding.toggle(id);
      return;
    }
    if (unfolded.includes(id)) {
      setUnfolded(unfolded.filter((item) => item !== id));
      return;
    }
    setUnfolded([...unfolded, id]);
  }

  function groupView(group: SprintGroup) {
    const { sprint, tasks } = group;
    const id = sprint?.id ?? BACKLOG;
    const collapsed = isFolded(group, id);
    const heading = {
      collapsed,
      onToggle: () => {
        toggle(group, id);
      },
    };
    return (
      <section key={id} aria-label={sprint?.name ?? "Backlog"}>
        {sprint && (
          <SprintHeading
            {...heading}
            projectKey={projectKey}
            sprint={sprint}
            totals={totalsOf(own.filter((task) => task.sprint?.id === sprint.id))}
            waits={running}
            onDialog={(kind) => {
              setDialog({ kind, sprint });
            }}
          />
        )}
        {!sprint && <GroupHeading {...heading} title="Backlog" count={tasks.length} />}
        {!collapsed && (
          <TaskRows
            label={`${sprint?.name ?? "Backlog"} tasks`}
            tasks={tasks}
            placeId={sprint?.id ?? null}
            fixed={isOver(group)}
            canAdd={canAdd && !isOver(group)}
            adding={adding === id}
            empty={emptyText(group)}
            onAdd={(title) => actions.add(title, null, { sprintId: sprint?.id })}
            onAddStart={() => {
              startAdding(id);
            }}
            onAddDone={() => {
              setAdding(undefined);
            }}
          />
        )}
      </section>
    );
  }

  return (
    <TaskViewFrame view={{ ...view, context }} fill className="-mt-4">
      <SprintToolbar
        view={view}
        settings={settings}
        idle={!running}
        onView={onView}
        onAdd={() => {
          startAdding(BACKLOG);
        }}
        onCreate={() => {
          setDialog({ kind: "create" });
        }}
        onSettingsChange={props.onSettingsChange}
      />
      <div className="@container min-h-0 flex-1 overflow-auto pb-10">
        <div className={width.className} style={width.style}>
          <TaskListHeader projectKey={projectKey} options={options} />
          {open.map(groupView)}
          {completed.length > 0 && (
            <h2 className="mx-6 mt-8 border-b border-border pb-2 pl-2 text-sm font-medium text-text-muted">
              Completed sprints
            </h2>
          )}
          {completed.map(groupView)}
        </div>
      </div>
      <SprintDialogs
        dialog={dialog}
        tasks={own}
        sprints={sprints}
        onClose={() => {
          setDialog(undefined);
        }}
      />
    </TaskViewFrame>
  );
}
