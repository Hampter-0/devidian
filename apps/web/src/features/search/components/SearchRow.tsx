import { useEffect, useRef, type MouseEvent } from "react";
import { cn } from "../../../lib/cn.js";
import type { SearchItem } from "../search-items.js";
import { HighlightedText } from "./HighlightedText.js";
import { SearchItemIcon } from "./SearchItemIcon.js";

interface SearchRowProps {
  item: SearchItem;
  id: string;
  active: boolean;
  words: string[];
  onPoint: () => void;
  onPick: (event: MouseEvent) => void;
}

export function SearchRow({ item, id, active, words, onPoint, onPick }: SearchRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { label, reference, detail, excerpt, done } = item;
  useEffect(() => {
    if (active) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [active]);

  return (
    <div
      ref={ref}
      id={id}
      role="option"
      aria-selected={active}
      // Not on enter: the list also moves under a pointer that stays where it is.
      onMouseMove={() => {
        if (!active) {
          onPoint();
        }
      }}
      onClick={onPick}
      className={cn(
        "flex min-h-10 cursor-pointer scroll-my-8 items-center gap-3 rounded-lg px-3 py-1.5 text-sm",
        active && "bg-panel-raised",
      )}
    >
      <span className="flex w-5 shrink-0 justify-center [&_svg]:size-4">
        <SearchItemIcon item={item} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn("truncate", done && "text-text-muted")}>
            <HighlightedText text={label} words={words} />
          </span>
          {reference && (
            <span className="shrink-0 text-xs text-text-muted tabular-nums">{reference}</span>
          )}
        </span>
        {excerpt && (
          <span className="block truncate text-xs text-text-muted">
            <HighlightedText text={excerpt} words={words} />
          </span>
        )}
      </span>
      {detail && (
        <span className="max-w-28 shrink-0 truncate text-xs text-text-muted sm:max-w-44">
          {detail}
        </span>
      )}
    </div>
  );
}
