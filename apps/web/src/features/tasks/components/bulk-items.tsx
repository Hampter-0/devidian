import { ESTIMATE_POINTS, type Person, type Task } from "@devidian/shared";
import { ArrowRightLeft, FolderOutput, Gauge, GitMerge, ListOrdered, UserPlus } from "lucide-react";
import type { DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { estimateLabel } from "../priority-labels.js";
import type { TaskListContextValue } from "../task-list-context.js";
import { TASK_TYPE_LABELS } from "../task-types.js";

interface BulkInput {
  // In list order.
  picked: Task[];
  people: Person[];
  context: TaskListContextValue;
}

// What else you can do with all selected tasks at once.
export function bulkItems({ picked, people, context }: BulkInput): DropdownMenuItem[] {
  const { actions, projects, projectKey, myTasks, selection } = context;
  // A subtask goes where its task goes.
  const own = picked.filter(({ parentId }) => parentId === null);
  const targets = projects.filter(({ key }) => key !== projectKey);
  const items: DropdownMenuItem[] = [
    {
      label: "Set estimate",
      icon: <Gauge />,
      items: [null, ...ESTIMATE_POINTS].map((estimate) => ({
        id: String(estimate),
        label: (estimate !== null && estimateLabel(estimate)) || "No estimate",
        onSelect: () => {
          picked.forEach((task) => void actions.update(task, { estimate }));
        },
      })),
    },
    {
      label: "Convert to",
      icon: <ArrowRightLeft />,
      items: TASK_TYPE_LABELS.map(([type, label]) => ({
        label,
        checked: picked.every((task) => task.type === type),
        onSelect: () => {
          picked.forEach((task) => void actions.update(task, { type }));
        },
      })),
    },
  ];
  if (people.length > 0) {
    items.push({
      label: "Add collaborator",
      icon: <UserPlus />,
      items: people.map((person) => ({
        id: person.id,
        label: person.name,
        onSelect: () => {
          picked
            .filter(({ collaborators }) => collaborators.every(({ id }) => id !== person.id))
            .forEach((task) => void actions.addCollaborators(task, [person]));
        },
      })),
    });
  }
  // My tasks has no project to take them from.
  if (!myTasks && own.length > 0 && targets.length > 0) {
    items.push({
      label: "Move to project",
      icon: <FolderOutput />,
      items: targets.map(({ key, name }) => ({
        id: key,
        label: name,
        onSelect: () => {
          selection.clear();
          void actions.moveAllToProject(own, projectKey, key);
        },
      })),
    });
  }
  if (picked.length > 1) {
    items.push(
      {
        label: "Make each wait for the one above",
        icon: <ListOrdered />,
        onSelect: () => void actions.chain(picked),
      },
      {
        label: "Merge duplicates into",
        icon: <GitMerge />,
        items: picked.map((kept) => ({
          id: kept.id,
          label: kept.title,
          onSelect: () => {
            selection.clear();
            void actions.mergeAll(
              picked.filter(({ id }) => id !== kept.id),
              kept.id,
            );
          },
        })),
      },
    );
  }
  return items;
}
