import { TASK_PRIORITIES, type Person, type Task } from "@devidian/shared";
import {
  CalendarDays,
  CircleCheck,
  Circle,
  FolderInput,
  Link,
  Rocket,
  MoreHorizontal,
  SignalHigh,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { sprintItems } from "../sprints/sprint-items.js";
import { PRIORITY_LABELS } from "../priority-labels.js";
import { BulkAssignButton } from "./BulkAssignButton.js";
import { bulkItems } from "./bulk-items.js";
import { BulkDueDateButton } from "./BulkDueDateButton.js";
import { PriorityIcon } from "./PriorityIcon.js";

interface IconButtonProps extends Omit<ComponentProps<"button">, "content"> {
  label: string;
}

function IconButton({ label, children, ...props }: IconButtonProps) {
  return (
    <Tooltip content={label} {...props}>
      <Button variant="ghost" size="icon" aria-label={label}>
        {children}
      </Button>
    </Tooltip>
  );
}

const PRIORITY_ORDER = [...TASK_PRIORITIES].reverse();

// Only people who can be assigned to every picked task, which may come from several projects.
function commonPeople(tasks: Task[], peopleFor: (projectKey: string) => Person[]) {
  const lists = [...new Set(tasks.map((task) => task.projectKey))].map(peopleFor);
  const [first = [], ...rest] = lists;
  return first.filter((person) => rest.every((list) => list.some(({ id }) => id === person.id)));
}

function completeLabel(allDone: boolean) {
  if (allDone) {
    return "Mark incomplete";
  }
  return "Mark complete";
}

function countLabel(count: number) {
  if (count === 1) {
    return "1 task selected";
  }
  return `${String(count)} tasks selected`;
}

// Floats at the bottom while tasks are picked, with actions for all of them.
export function SelectionBar() {
  const context = useTaskListContext();
  const { actions, sections, peopleFor, urlOf, selection, ordered, looseName, sprints } = context;
  const picked = ordered.filter((task) => selection.has(task.id));
  if (picked.length === 0) {
    return null;
  }

  function forAll(run: (task: Task, index: number) => unknown) {
    picked.forEach((task, index) => void run(task, index));
  }

  const allDone = picked.every((task) => task.completed);
  function setCompleted(completed: boolean) {
    picked
      .filter((task) => task.completed !== completed)
      .forEach((task) => void actions.toggle(task));
  }
  // With some tasks done and some not, the button completes them all and the menu undoes it.
  const markIncomplete: DropdownMenuItem[] = [];
  if (!allDone && picked.some((task) => task.completed)) {
    markIncomplete.push({
      label: "Mark incomplete",
      icon: <Circle />,
      onSelect: () => {
        setCompleted(false);
      },
    });
  }

  const people = commonPeople(picked, peopleFor);
  const targets = [{ id: null, name: looseName }, ...sections.list];
  return (
    <div
      role="toolbar"
      aria-label="Selected tasks"
      className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-border bg-panel-raised py-1.5 pr-1.5 pl-5 shadow-2xl shadow-black/50"
    >
      <span className="mr-3 text-sm whitespace-nowrap">{countLabel(picked.length)}</span>
      {sections.list.length > 0 && (
        <DropdownMenu
          items={targets.map((section) => ({
            label: section.name,
            onSelect: () => {
              forAll((task, index) => actions.moveToSection(task, section.id, index));
            },
          }))}
          trigger={
            <IconButton label="Move to section">
              <FolderInput />
            </IconButton>
          }
        />
      )}
      {sprints && (
        <DropdownMenu
          items={sprintItems(sprints, (sprint) => {
            forAll((task) => actions.setSprint(task, sprint));
          })}
          trigger={
            <IconButton label="Move to sprint">
              <Rocket />
            </IconButton>
          }
        />
      )}
      <IconButton
        label={completeLabel(allDone)}
        onClick={() => {
          setCompleted(!allDone);
        }}
      >
        <CircleCheck className={cn(allDone && "text-success")} />
      </IconButton>
      <BulkAssignButton
        tasks={picked}
        people={people}
        onChange={(task, assigneeIds) => void actions.update(task, { assigneeIds })}
        trigger={
          <IconButton label="Assign">
            <UserRound />
          </IconButton>
        }
      />
      <BulkDueDateButton
        onChange={(dates) => {
          forAll((task) => actions.update(task, dates));
        }}
        trigger={
          <IconButton label="Set due date">
            <CalendarDays />
          </IconButton>
        }
      />
      <DropdownMenu
        items={PRIORITY_ORDER.map((priority) => ({
          label: PRIORITY_LABELS[priority],
          icon: <PriorityIcon priority={priority} />,
          onSelect: () => {
            forAll((task) => actions.update(task, { priority }));
          },
        }))}
        trigger={
          <IconButton label="Set priority">
            <SignalHigh />
          </IconButton>
        }
      />
      <IconButton
        label="Delete tasks"
        onClick={() => {
          forAll((task) => actions.remove(task));
          selection.clear();
        }}
      >
        <Trash2 />
      </IconButton>
      <DropdownMenu
        items={[
          ...markIncomplete,
          ...bulkItems({ picked, people, context }),
          {
            label: "Copy task links",
            icon: <Link />,
            separated: true,
            onSelect: () => {
              const links = picked.map(urlOf);
              void navigator.clipboard.writeText(links.join("\n"));
            },
          },
        ]}
        trigger={
          <IconButton label="More actions">
            <MoreHorizontal />
          </IconButton>
        }
      />
      <span aria-hidden className="mx-1 h-5 w-px bg-border" />
      <IconButton label="Clear selection" onClick={selection.clear}>
        <X />
      </IconButton>
    </div>
  );
}
