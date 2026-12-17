import { CalendarArrowUp, CalendarDays, ChevronDown, CircleCheck, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { DAY_CHOICES } from "../filter-choices.js";
import type { DueRange, ViewChanges, ViewSettings } from "../view-settings.js";

const CHIP =
  "flex h-8 cursor-pointer items-center gap-1.5 border border-border px-2.5 text-sm text-text hover:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted";
const ACTIVE = "border-obsidian-500 bg-obsidian-500/15";

interface ChipProps {
  active: boolean;
  icon: ReactNode;
  label: string;
  className?: string;
  onClick: () => void;
}

function Chip({ active, icon, label, className, onClick }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(CHIP, "rounded-md", active && ACTIVE, className)}
    >
      {icon}
      {label}
    </button>
  );
}

interface QuickFiltersProps {
  settings: ViewSettings;
  // "Just my tasks" makes no sense in My tasks.
  showMine: boolean;
  onChange: (changes: ViewChanges) => void;
}

// One click filters that turn off with a second click.
export function QuickFilters({ settings, showMine, onChange }: QuickFiltersProps) {
  const completed = settings.show === "completed";

  function toggleDue(due: DueRange) {
    if (settings.due === due) {
      onChange({ due: undefined });
      return;
    }
    onChange({ due });
  }

  function toggleShow(show: "incomplete" | "completed") {
    if (settings.show === show) {
      onChange({ show: "all", done: undefined });
      return;
    }
    onChange({ show, done: undefined });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Chip
        active={settings.show === "incomplete"}
        icon={<CircleCheck />}
        label="Incomplete tasks"
        onClick={() => {
          toggleShow("incomplete");
        }}
      />
      <div className="flex">
        <Chip
          active={completed}
          icon={<CircleCheck />}
          label="Completed tasks"
          className="rounded-r-none"
          onClick={() => {
            toggleShow("completed");
          }}
        />
        <DropdownMenu
          modal={false}
          trigger={
            <button
              type="button"
              aria-label="Completed when"
              className={cn(CHIP, "-ml-px rounded-r-md px-1.5", completed && ACTIVE)}
            >
              <ChevronDown />
            </button>
          }
          items={[
            {
              label: "All completed tasks",
              checked: completed && settings.done === undefined,
              onSelect: () => {
                onChange({ show: "completed", done: undefined });
              },
            },
            ...DAY_CHOICES.map((choice) => ({
              label: `Completed ${choice.label.toLowerCase()}`,
              checked: settings.done === choice.value,
              onSelect: () => {
                onChange({ show: "completed", done: choice.value });
              },
            })),
          ]}
        />
      </div>
      {showMine && (
        <Chip
          active={settings.mine === true}
          icon={<UserRound />}
          label="Just my tasks"
          onClick={() => {
            onChange({ mine: !settings.mine });
          }}
        />
      )}
      <Chip
        active={settings.due === "this-week"}
        icon={<CalendarDays />}
        label="Due this week"
        onClick={() => {
          toggleDue("this-week");
        }}
      />
      <Chip
        active={settings.due === "next-week"}
        icon={<CalendarArrowUp />}
        label="Due next week"
        onClick={() => {
          toggleDue("next-week");
        }}
      />
    </div>
  );
}
