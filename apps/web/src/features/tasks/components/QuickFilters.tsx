import {
  CalendarArrowUp,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Rocket,
  UserRound,
} from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { CHIP, CHIP_ACTIVE, ToggleChip } from "../../../components/ui/ToggleChip.js";
import { cn } from "../../../lib/cn.js";
import { DAY_CHOICES } from "../filter-choices.js";
import type { DueRange, ViewChanges, ViewSettings } from "../view-settings.js";

interface QuickFiltersProps {
  settings: ViewSettings;
  // "Just my tasks" makes no sense in My tasks.
  showMine: boolean;
  showSprint: boolean;
  onChange: (changes: ViewChanges) => void;
}

// One click filters that turn off with a second click.
export function QuickFilters({ settings, showMine, showSprint, onChange }: QuickFiltersProps) {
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

  function toggleSprint() {
    if (settings.sprint === "current") {
      onChange({ sprint: undefined });
      return;
    }
    onChange({ sprint: "current" });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <ToggleChip
        active={settings.show === "incomplete"}
        icon={<CircleCheck />}
        label="Incomplete tasks"
        onClick={() => {
          toggleShow("incomplete");
        }}
      />
      <div className="flex">
        <ToggleChip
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
              className={cn(CHIP, "-ml-px rounded-r-md px-1.5", completed && CHIP_ACTIVE)}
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
        <ToggleChip
          active={settings.mine === true}
          icon={<UserRound />}
          label="Just my tasks"
          onClick={() => {
            onChange({ mine: !settings.mine });
          }}
        />
      )}
      {showSprint && (
        <ToggleChip
          active={settings.sprint === "current"}
          icon={<Rocket />}
          label="Current sprint"
          onClick={() => {
            toggleSprint();
          }}
        />
      )}
      <ToggleChip
        active={settings.due === "this-week"}
        icon={<CalendarDays />}
        label="Due this week"
        onClick={() => {
          toggleDue("this-week");
        }}
      />
      <ToggleChip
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
