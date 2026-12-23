import { useNavigate } from "@tanstack/react-router";
import type { InboxSort, Person } from "@devidian/shared";
import { Archive, ArrowUpDown, MoreHorizontal, Rows3, Settings } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import type { InboxFilters } from "../inbox-search.js";
import type { Density } from "../use-density.js";
import { InboxFilter } from "./InboxFilter.js";

const SORTS: Record<InboxSort, string> = {
  newest: "Newest",
  relevance: "Relevance",
};

const DENSITIES: Record<Density, string> = {
  detailed: "Detailed",
  compact: "Compact",
};

interface InboxToolbarProps {
  filters: InboxFilters;
  people: Person[];
  density: Density;
  onChange: (changes: InboxFilters) => void;
  onDensityChange: (density: Density) => void;
  onArchiveAll: () => void;
}

export function InboxToolbar(props: InboxToolbarProps) {
  const { filters, people, density, onChange, onDensityChange, onArchiveAll } = props;
  const navigate = useNavigate();
  const sort = filters.sort ?? "newest";
  return (
    <div className="flex flex-wrap items-center gap-1 px-4 pt-3 md:px-8">
      <InboxFilter filters={filters} people={people} onChange={onChange} />
      <DropdownMenu
        trigger={
          <Button variant="ghost" size="sm">
            <ArrowUpDown />
            Sort: {SORTS[sort]}
          </Button>
        }
        items={[
          {
            label: "Newest first",
            checked: sort === "newest",
            onSelect: () => {
              onChange({ sort: undefined });
            },
          },
          {
            label: "Relevance: unread and for you first",
            checked: sort === "relevance",
            onSelect: () => {
              onChange({ sort: "relevance" });
            },
          },
        ]}
      />
      <DropdownMenu
        trigger={
          <Button variant="ghost" size="sm">
            <Rows3 />
            Density: {DENSITIES[density]}
          </Button>
        }
        items={(["detailed", "compact"] as const).map((name) => ({
          label: DENSITIES[name],
          checked: name === density,
          onSelect: () => {
            onDensityChange(name);
          },
        }))}
      />
      <DropdownMenu
        trigger={
          <Button variant="ghost" size="icon" className="size-8" aria-label="More inbox actions">
            <MoreHorizontal />
          </Button>
        }
        items={[
          {
            label: "Manage notifications",
            icon: <Settings />,
            onSelect: () => void navigate({ to: "/settings/notifications" }),
          },
          { label: "Archive all notifications", icon: <Archive />, onSelect: onArchiveAll },
        ]}
      />
    </div>
  );
}
