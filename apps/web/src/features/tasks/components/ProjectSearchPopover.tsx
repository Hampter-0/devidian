import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, type ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { useProjectSearch } from "../use-project-search.js";
import { ProjectChoice } from "./ProjectChoice.js";

const ROW =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-border/70 data-[first=true]:bg-border/70";

interface ProjectSearchPopoverProps {
  task: Task;
  // Shown in the box before the text field, such as the projects it already has.
  before?: ReactNode;
  className?: string;
  onDone: () => void;
}

// A text field with the projects that match under it; it stays open to add several.
export function ProjectSearchPopover(props: ProjectSearchPopoverProps) {
  const { task, before, className, onDone } = props;
  const { peopleFor } = useTaskListContext();
  const search = useProjectSearch(task, onDone);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  return (
    <Popover.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onDone();
        }
      }}
    >
      <Popover.Anchor asChild>
        <div
          ref={box}
          className={cn(
            "flex min-h-8 flex-wrap items-center gap-1 rounded border border-obsidian-500 bg-panel px-1.5 py-1",
            className,
          )}
        >
          {before}
          <input
            ref={input}
            autoFocus
            aria-label="Add to a project"
            placeholder="Add to a project"
            value={search.query}
            onChange={(event) => {
              search.setQuery(event.target.value);
            }}
            onKeyDown={search.onKeyDown}
            className="h-6 min-w-24 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted"
          />
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          aria-label="Projects"
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (event.target instanceof Node && box.current?.contains(event.target)) {
              event.preventDefault();
            }
          }}
          className="z-50 max-h-(--radix-popover-content-available-height) w-80 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {search.matches.map((project, index) => (
            <ProjectChoice
              key={project.key}
              project={project}
              query={search.name}
              people={peopleFor(project.key)}
              className={ROW}
              first={index === 0 && search.name !== ""}
              onPick={() => {
                search.pick(project.key);
                input.current?.focus();
              }}
            />
          ))}
          {search.canCreate && (
            <button type="button" onClick={search.create} className={ROW}>
              <Plus className="size-4 text-text-muted" />
              <span className="truncate">Create project “{search.name}”</span>
            </button>
          )}
          {search.matches.length === 0 && !search.canCreate && (
            <p className="px-2.5 py-2 text-sm text-text-muted">No other projects</p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
