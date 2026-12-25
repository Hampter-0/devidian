import { ChevronRight, Search } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "../../../lib/cn.js";
import type { InsertPlace } from "./CanvasToolbar.js";
import { CATEGORIES, findItems, firstItems, SINGLES, type InsertItem } from "./insert-items.js";

interface InsertMenuProps {
  place: InsertPlace;
  onPick: (item: InsertItem) => void;
  onDrag: (item: InsertItem) => void;
  onClose: () => void;
}

const MOVES: Record<string, (columns: number) => number> = {
  ArrowRight: () => 1,
  ArrowLeft: () => -1,
  ArrowDown: (columns) => columns,
  ArrowUp: (columns) => -columns,
};

const COLUMNS = 5;

// Everything you can put on the canvas, to look through or to search.
export function InsertMenu({ place, onPick, onDrag, onClose }: InsertMenuProps) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | undefined>(() => {
    if (place === "icons") {
      return "icons";
    }
    return undefined;
  });
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const open = CATEGORIES.find(({ id }) => id === openId);
  const searching = query.trim() !== "";
  const top = !searching && !open;

  let items: InsertItem[] = SINGLES;
  if (open) {
    items = firstItems(open.items);
  }
  if (searching) {
    items = findItems(query);
  }
  let categories = CATEGORIES;
  if (!top) {
    categories = [];
  }
  const count = categories.length + items.length;

  useEffect(() => {
    const [chosen] = list.current?.querySelectorAll('[aria-selected="true"]') ?? [];
    chosen?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function go(id: string | undefined) {
    setOpenId(id);
    setQuery("");
    setActive(0);
  }

  function choose(index: number) {
    const category = categories[index];
    if (category) {
      go(category.id);
      return;
    }
    const item = items[index - categories.length];
    if (item) {
      onPick(item);
    }
  }

  function handleKey(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      choose(active);
      return;
    }
    if (event.key === "Backspace" && query === "" && open) {
      go(undefined);
      return;
    }
    let columns = COLUMNS;
    if (top) {
      columns = 1;
    }
    const by = MOVES[event.key]?.(columns);
    if (by !== undefined && (Math.abs(by) !== 1 || top || query === "")) {
      event.preventDefault();
      setActive(Math.min(count - 1, Math.max(0, active + by)));
    }
  }

  const names = [...categories, ...items].map(({ label }) => label);
  return (
    <section
      aria-label="Insert"
      onKeyDown={handleKey}
      className="flex h-[min(100%,29rem)] w-72 flex-col overflow-hidden rounded-lg border border-border bg-panel text-sm shadow-xl shadow-black/40"
    >
      <label className="flex items-center gap-2 px-4 pt-3 pb-2">
        <Search aria-hidden className="size-4 shrink-0 text-text-muted" />
        <input
          autoFocus
          aria-label="Insert item"
          placeholder="Insert item"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-muted"
        />
      </label>
      {!searching && (
        <nav aria-label="Categories" className="px-4 py-1 text-xs font-medium">
          <button
            type="button"
            className="cursor-pointer"
            onClick={() => {
              go(undefined);
            }}
          >
            All categories
          </button>
          {open && ` / ${open.label}`}
        </nav>
      )}
      <div
        ref={list}
        role="listbox"
        aria-label="Items"
        className="min-h-0 flex-1 overflow-y-auto p-4 pt-2"
      >
        {categories.map(({ id, label, description, icon }, index) => (
          <button
            key={id}
            type="button"
            role="option"
            aria-label={label}
            aria-selected={index === active}
            className="mb-2 flex w-full cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-left hover:bg-panel-raised aria-selected:border-text-muted aria-selected:bg-panel-raised"
            onClick={() => {
              choose(index);
            }}
          >
            <span className="[&_svg]:size-5">{icon}</span>
            <span className="flex-1">
              <span className="block font-medium">{label}</span>
              <span className="block text-xs text-text-muted">{description}</span>
            </span>
            <ChevronRight className="size-4 text-text-muted" />
          </button>
        ))}
        <div className={cn("grid gap-2", top && "grid-cols-4", !top && "grid-cols-5")}>
          {items.map((item, at) => {
            const index = at + categories.length;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-label={item.label}
                aria-selected={index === active}
                title={item.label}
                draggable={item.make !== undefined}
                onDragStart={() => {
                  onDrag(item);
                }}
                onDragEnd={onClose}
                onClick={() => {
                  choose(index);
                }}
                className="group/item min-w-0 cursor-pointer text-center"
              >
                <span className="grid h-10 place-items-center rounded-md border border-border group-hover/item:bg-panel-raised group-aria-selected/item:border-text-muted group-aria-selected/item:bg-panel-raised [&_svg]:size-5">
                  {item.icon}
                </span>
                <span className="mt-1 block truncate text-[10px]">{item.label}</span>
              </button>
            );
          })}
        </div>
        {items.length === 0 && <p className="text-text-muted">Nothing found</p>}
      </div>
      <p
        aria-hidden
        className="flex justify-between gap-2 border-t border-border px-4 py-2 text-xs text-text-muted"
      >
        <span className="truncate text-text">{names[active]}</span>
        <span className="shrink-0">Arrows and Enter</span>
      </p>
    </section>
  );
}
