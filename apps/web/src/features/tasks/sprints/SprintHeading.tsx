import type { Sprint } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ChevronDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { estimateLabel } from "../priority-labels.js";
import type { SprintDialogKind } from "./SprintDialogs.js";
import { daysLabel, timeLeft } from "./sprint-days.js";
import type { Totals } from "./sprint-groups.js";
import { SprintProgress } from "./SprintProgress.js";

interface SprintHeadingProps {
  projectKey: string;
  sprint: Sprint;
  totals: Totals;
  collapsed: boolean;
  // Another sprint is running, so this one has to wait.
  waits: boolean;
  onToggle: () => void;
  onDialog: (kind: SprintDialogKind) => void;
}

function toggleLabel(collapsed: boolean, name: string) {
  if (collapsed) {
    return `Expand ${name}`;
  }
  return `Collapse ${name}`;
}

export function sizeLabel({ tasks, points }: Totals) {
  let count = `${String(tasks)} tasks`;
  if (tasks === 1) {
    count = "1 task";
  }
  if (points === 0) {
    return count;
  }
  return `${count} · ${estimateLabel(points)}`;
}

// A sprint's name, days and size, with the button for its next step.
export function SprintHeading(props: SprintHeadingProps) {
  const { projectKey, sprint, totals, collapsed, waits, onToggle, onDialog } = props;
  const { name, state } = sprint;
  const today = todayIsoDate();
  const active = state === "active";
  return (
    <div className="mx-6 max-w-[calc(100cqw-3rem)] py-3 md:sticky md:left-6 md:w-fit">
      <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 pl-2">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            aria-label={toggleLabel(collapsed, name)}
            aria-expanded={!collapsed}
            onClick={onToggle}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-panel-raised hover:text-text"
          >
            <ChevronDown className={cn("size-4 transition-transform", collapsed && "-rotate-90")} />
          </button>
          <h3 className="truncate px-1.75 text-base font-semibold">{name}</h3>
          {active && <Badge tone="accent">Current</Badge>}
        </div>
        <span className="text-sm text-text-muted">{daysLabel(sprint, today)}</span>
        {active && <span className="text-sm text-text-muted">{timeLeft(sprint, today)}</span>}
        <span className="text-sm text-text-muted">{sizeLabel(totals)}</span>
        {state !== "planned" && <SprintProgress totals={totals} />}
        <div className="flex items-center gap-1">
          {active && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onDialog("complete");
                }}
              >
                Complete sprint
              </Button>
              <Link
                to="/projects/$key/board"
                params={{ key: projectKey }}
                search={{ sprint: "current" }}
                className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium text-text-muted hover:bg-panel-raised hover:text-text"
              >
                Open board
              </Link>
            </>
          )}
          {state === "planned" && (
            <Button
              variant="secondary"
              size="sm"
              disabled={waits}
              onClick={() => {
                onDialog("start");
              }}
            >
              Start sprint
            </Button>
          )}
          <DropdownMenu
            align="end"
            items={[
              {
                label: "Edit sprint",
                icon: <Pencil />,
                onSelect: () => {
                  onDialog("edit");
                },
              },
              {
                label: "Delete sprint",
                icon: <Trash2 />,
                danger: true,
                onSelect: () => {
                  onDialog("delete");
                },
              },
            ]}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Actions for ${name}`}
              >
                <MoreHorizontal />
              </Button>
            }
          />
        </div>
      </div>
      {sprint.goal && <p className="pt-1 pl-10.5 text-sm text-text-muted">{sprint.goal}</p>}
    </div>
  );
}
