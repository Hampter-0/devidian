import { taskRef, type DependencyInput, type Task, type TaskLink } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Ban, ChevronDown, Hourglass, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { TaskSearchList } from "./TaskSearchList.js";

type Kind = DependencyInput["kind"];

const KINDS: Record<Kind, string> = { blockedBy: "Blocked by", blocking: "Blocking" };

function DependencyRow({ task, link, kind }: { task: Task; link: TaskLink; kind: Kind }) {
  const { actions } = useTaskListContext();
  const ref = taskRef(link.projectKey, link.number);
  return (
    <li className="group/link flex h-8 items-center gap-2 text-sm">
      {kind === "blockedBy" && <Hourglass className="size-3.5 shrink-0 text-text-muted" />}
      {kind === "blocking" && <Ban className="size-3.5 shrink-0 text-text-muted" />}
      <span className="shrink-0 text-xs text-text-muted">{KINDS[kind]}</span>
      <Link
        to="/tasks/$ref"
        params={{ ref }}
        className={cn("min-w-0 truncate hover:underline", link.completed && "text-text-muted")}
      >
        {link.title}
      </Link>
      <button
        type="button"
        aria-label={`Remove dependency on ${link.title}`}
        onClick={() => void actions.removeDependency(task, { otherId: link.id, kind })}
        className="ml-auto cursor-pointer rounded p-1 text-text-muted group-hover/link:opacity-100 hover:bg-border/70 hover:text-text focus-visible:opacity-100 md:opacity-0"
      >
        <X className="size-3.5" />
      </button>
    </li>
  );
}

// The tasks this one waits for, and the ones that wait for it.
export function DependenciesField({ task }: { task: Task }) {
  const { actions } = useTaskListContext();
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<Kind>("blockedBy");
  const kinds: Kind[] = ["blockedBy", "blocking"];
  return (
    <div className="min-w-0 flex-1">
      <ul>
        {kinds.flatMap((each) =>
          task[each].map((link) => (
            <DependencyRow key={each + link.id} task={task} link={link} kind={each} />
          )),
        )}
      </ul>
      {!adding && (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-1.5 px-1.5"
          onClick={() => {
            setAdding(true);
          }}
        >
          Add dependencies
        </Button>
      )}
      {adding && (
        <div className="flex items-start gap-2">
          <DropdownMenu
            items={kinds.map((each) => ({
              label: KINDS[each],
              checked: each === kind,
              onSelect: () => {
                setKind(each);
              },
            }))}
            trigger={
              <Button variant="secondary" size="sm" className="px-2">
                {KINDS[kind]}
                <ChevronDown />
              </Button>
            }
          />
          <TaskSearchList
            exceptId={task.id}
            placeholder="Find a task"
            onPick={(link) => {
              setAdding(false);
              void actions.addDependency(task, { otherId: link.id, kind });
            }}
            onCancel={() => {
              setAdding(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
