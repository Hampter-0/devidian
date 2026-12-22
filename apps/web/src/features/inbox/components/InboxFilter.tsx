import type { Person } from "@devidian/shared";
import { AtSign, ChevronDown, ListFilter, MailOpen, UserRound, UserRoundPlus } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, useState, type ReactNode } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { ToggleChip } from "../../../components/ui/ToggleChip.js";
import { useCloseOnOutside } from "../../../components/ui/use-close-on-outside.js";
import { useQuietFocusReturn } from "../../../components/ui/use-quiet-focus-return.js";
import { cn } from "../../../lib/cn.js";
import { filterCount, NO_FILTERS, type InboxFilters } from "../inbox-search.js";

type Quick = "mentions" | "assignedToMe" | "assignedByMe" | "unread";

const QUICK: [Quick, string, ReactNode][] = [
  ["mentions", "Mentions", <AtSign key="mentions" />],
  ["assignedToMe", "Assigned to me", <UserRound key="to" />],
  ["assignedByMe", "Assigned by me", <UserRoundPlus key="by" />],
  ["unread", "Unread only", <MailOpen key="unread" />],
];

function buttonLabel(count: number) {
  if (count === 0) {
    return "Filter";
  }
  return `Filters: ${String(count)}`;
}

interface InboxFilterProps {
  filters: InboxFilters;
  people: Person[];
  onChange: (changes: InboxFilters) => void;
}

export function InboxFilter({ filters, people, onChange }: InboxFilterProps) {
  const quiet = useQuietFocusReturn();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useCloseOnOutside(
    open,
    () => {
      setOpen(false);
    },
    trigger,
  );
  const count = filterCount(filters);
  const from = people.find(({ id }) => id === filters.from);

  function toggle(name: Quick) {
    if (filters[name]) {
      onChange({ [name]: undefined });
      return;
    }
    onChange({ [name]: true });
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
        className="z-40 w-[min(36rem,calc(100vw-2rem))] space-y-4 rounded-lg bg-panel-raised p-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Filters</h2>
          <Button
            variant="ghost"
            size="sm"
            disabled={count === 0}
            onClick={() => {
              onChange(NO_FILTERS);
            }}
          >
            Clear
          </Button>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-text-muted">Quick filters</p>
          <div className="flex flex-wrap gap-2">
            {QUICK.map(([name, label, icon]) => (
              <ToggleChip
                key={name}
                active={filters[name] === true}
                icon={icon}
                label={label}
                onClick={() => {
                  toggle(name);
                }}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-text-muted">From</span>
          <DropdownMenu
            modal={false}
            trigger={
              <Button variant="secondary" size="sm">
                {from?.name ?? "Anyone"}
                <ChevronDown />
              </Button>
            }
            items={[
              {
                label: "Anyone",
                checked: !from,
                onSelect: () => {
                  onChange({ from: undefined });
                },
              },
              ...people.map((person) => ({
                label: person.name,
                icon: <Avatar name={person.name} src={person.image} size="sm" />,
                checked: person.id === filters.from,
                onSelect: () => {
                  onChange({ from: person.id });
                },
              })),
            ]}
          />
        </div>
      </PopoverPanel>
    </Popover.Root>
  );
}
