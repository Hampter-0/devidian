import { taskRef, type TaskLink } from "@devidian/shared";
import { useEffect, useState } from "react";
import { cn } from "../../../lib/cn.js";
import { searchTasks } from "../task-extras.api.js";

interface TaskSearchListProps {
  exceptId: string;
  placeholder: string;
  // Leaves out tasks that don't fit.
  fits?: (link: TaskLink) => boolean;
  onPick: (link: TaskLink) => void;
  onCancel: () => void;
}

const TYPING_PAUSE = 200;

function useFoundTasks(query: string, exceptId: string) {
  const [found, setFound] = useState<TaskLink[]>([]);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      searchTasks(query.trim(), exceptId)
        .then((links) => {
          if (active) {
            setFound(links);
          }
        })
        .catch(() => undefined);
    }, TYPING_PAUSE);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, exceptId]);
  return found;
}

// The key of a task without a project means nothing to people.
function shownRef(link: TaskLink) {
  if (link.projectName === "") {
    return `#${String(link.number)}`;
  }
  return taskRef(link.projectKey, link.number);
}

// Finds another task by its name.
export function TaskSearchList(props: TaskSearchListProps) {
  const { exceptId, placeholder, fits = () => true, onPick, onCancel } = props;
  const [query, setQuery] = useState("");
  const found = useFoundTasks(query, exceptId).filter(fits);
  return (
    <div className="min-w-0 flex-1">
      <input
        autoFocus
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onCancel();
          }
        }}
        className="h-8 w-full rounded border border-obsidian-500 bg-transparent px-2 text-sm outline-none placeholder:text-text-muted"
      />
      <ul className="mt-1 max-h-52 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 empty:hidden">
        {found.map((link) => (
          <li key={link.id}>
            <button
              type="button"
              onClick={() => {
                onPick(link);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-border/70"
            >
              <span className="shrink-0 text-xs text-text-muted tabular-nums">
                {shownRef(link)}
              </span>
              <span className={cn("truncate", link.completed && "text-text-muted")}>
                {link.title}
              </span>
              <span className="ml-auto max-w-32 shrink-0 truncate text-xs text-text-muted">
                {link.projectName}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
