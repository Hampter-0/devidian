import type { Task } from "@devidian/shared";
import { Lock, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { ProjectChoice } from "./ProjectChoice.js";
import { useQuietFocusReturn } from "../../../components/ui/use-quiet-focus-return.js";

const ROW =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-border/70 data-[first=true]:bg-border/70";

// My tasks: puts a task in one of your projects, or back to only you, by typing its name.
export function ProjectPicker({ task, children }: { task: Task; children: ReactNode }) {
  const quiet = useQuietFocusReturn();
  const { myTasks, peopleFor, actions } = useTaskListContext();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  if (!myTasks) {
    return null;
  }
  const { personalKey, projects } = myTasks;
  const inProject = task.projectKey !== personalKey;
  const matches = projects.filter(
    (project) =>
      project.key !== task.projectKey && project.name.toLowerCase().includes(query.toLowerCase()),
  );

  function pick(projectKey: string) {
    setOpen(false);
    setQuery("");
    void actions.moveToProject(task, projectKey);
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          {...quiet}
          aria-label="Move to project"
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          className="z-50 flex max-h-(--radix-popover-content-available-height) w-80 flex-col rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          <input
            aria-label="Search projects"
            placeholder="Search projects"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            onKeyDown={(event) => {
              const first = matches[0];
              if (event.key === "Enter" && first) {
                pick(first.key);
              }
            }}
            className="mb-1 h-9 shrink-0 rounded-md border border-obsidian-500 bg-transparent px-2.5 text-sm outline-none placeholder:text-text-muted"
          />
          <div className="min-h-0 overflow-y-auto">
            {matches.map((project, index) => (
              <ProjectChoice
                key={project.key}
                project={project}
                query={query}
                people={peopleFor(project.key)}
                className={ROW}
                first={index === 0 && query !== ""}
                onPick={() => {
                  pick(project.key);
                }}
              />
            ))}
            {matches.length === 0 && (
              <p className="px-2.5 py-2 text-sm text-text-muted">No projects match</p>
            )}
            {inProject && (
              <button
                type="button"
                onClick={() => {
                  pick(personalKey);
                }}
                className={cn(ROW, "mt-1 border-t border-border text-text-muted [&_svg]:size-4")}
              >
                <Lock />
                Only me, without a project
              </button>
            )}
          </div>
          {projects.length === 0 && (
            <p className="flex items-center gap-2 px-2.5 py-2 text-sm text-text-muted [&_svg]:size-4">
              <Plus />
              Make a project in the sidebar first
            </p>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
