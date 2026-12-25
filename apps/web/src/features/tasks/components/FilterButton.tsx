import type { Field } from "@devidian/shared";
import { ListFilter, Plus } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, useState } from "react";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { customFilter, FILTER_FIELDS, hasFilterList, type FilterField } from "../filter-fields.js";
import {
  activeFilterCount,
  CLEARED_FILTERS,
  type ViewChanges,
  type ViewSettings,
  withFieldFilter,
} from "../view-settings.js";
import { FilterRow, type FilterOptions } from "./FilterRow.js";
import { QuickFilters } from "./QuickFilters.js";
import { useCloseOnOutside } from "../../../components/ui/use-close-on-outside.js";
import { useQuietFocusReturn } from "../../../components/ui/use-quiet-focus-return.js";

interface FilterButtonProps {
  settings: ViewSettings;
  options: FilterOptions;
  myTasks: boolean;
  // Tasks of every project, for anyone.
  across?: boolean;
  fields: Field[];
  onChange: (changes: ViewChanges) => void;
}

function buttonLabel(count: number) {
  if (count === 0) {
    return "Filter";
  }
  return `Filters: ${String(count)}`;
}

// The Filter button and its panel: quick filters on top, then one row per filter.
export function FilterButton({
  settings,
  options,
  myTasks,
  across = false,
  fields: custom,
  onChange,
}: FilterButtonProps) {
  const quiet = useQuietFocusReturn();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useCloseOnOutside(open, closePanel, trigger);
  // Fields added from the menu that have nothing ticked yet.
  const [pending, setPending] = useState<FilterField["id"][]>([]);
  const fields = [
    ...FILTER_FIELDS.filter((field) => {
      if (field.id === "sprint") {
        return options.sprints.length > 0 || field.isSet(settings);
      }
      return myTasks || !field.myTasksOnly;
    }),
    ...custom.map(customFilter),
  ];
  const shown = fields.filter((field) => field.isSet(settings) || pending.includes(field.id));
  const addable = fields.filter((field) => !shown.includes(field));
  const count = activeFilterCount(settings);

  function closePanel() {
    setOpen(false);
  }

  function add(field: FilterField) {
    if (field.custom && !hasFilterList(field.custom)) {
      onChange(withFieldFilter(settings, field.custom.id, ["set"]));
      return;
    }
    if (field.start) {
      onChange(field.start);
      return;
    }
    setPending((current) => [...current, field.id]);
  }

  function remove(field: FilterField) {
    setPending((current) => current.filter((id) => id !== field.id));
    if (field.custom) {
      onChange(withFieldFilter(settings, field.custom.id, undefined));
      return;
    }
    onChange(field.clear);
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button ref={trigger} variant="ghost" size="sm" className={cn(count > 0 && "text-text")}>
          <ListFilter />
          {buttonLabel(count)}
        </Button>
      </Popover.Trigger>
      <PopoverPanel
        {...quiet}
        aria-label="Filters"
        side="bottom"
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className="z-40 w-[min(36rem,calc(100vw-2rem))] space-y-4 rounded-lg border border-border bg-panel-raised p-4 shadow-xl shadow-black/40"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Filters</h2>
          <Button
            variant="ghost"
            size="sm"
            disabled={count === 0 && pending.length === 0}
            onClick={() => {
              setPending([]);
              onChange(CLEARED_FILTERS);
            }}
          >
            Clear
          </Button>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-text-muted">Quick filters</p>
          <QuickFilters
            settings={settings}
            showMine={!myTasks || across}
            showSprint={options.sprints.some(({ state }) => state === "active")}
            onChange={onChange}
          />
        </div>
        {shown.length > 0 && (
          <div className="space-y-2">
            {shown.map((field) => (
              <FilterRow
                key={field.id}
                field={field}
                settings={settings}
                options={options}
                onChange={onChange}
                onRemove={() => {
                  remove(field);
                }}
              />
            ))}
          </div>
        )}
        {addable.length > 0 && (
          <DropdownMenu
            modal={false}
            align="start"
            trigger={
              <Button variant="ghost" size="sm">
                <Plus />
                Add filter
              </Button>
            }
            items={addable.map((field) => ({
              label: field.label,
              icon: field.icon,
              onSelect: () => {
                add(field);
              },
            }))}
          />
        )}
      </PopoverPanel>
    </Popover.Root>
  );
}
