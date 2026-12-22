import { useEffect, useRef } from "react";
import { cn } from "../../../lib/cn.js";

interface TimeOptionsProps {
  times: string[];
  // Which one Enter or the arrow keys are on.
  at: number;
  label: string;
  onChoose: (time: string) => void;
}

const OPTION_HEIGHT = 32;

export function TimeOptions({ times, at, label, onChoose }: TimeOptionsProps) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (list.current) {
      list.current.scrollTop = at * OPTION_HEIGHT;
    }
  }, [at]);
  return (
    <ul
      ref={list}
      role="listbox"
      aria-label={label}
      className="absolute inset-x-0 top-10 z-10 max-h-52 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
    >
      {times.map((time, index) => (
        <li
          key={time}
          role="option"
          aria-selected={index === at}
          // Keeps the focus in the field, so leaving it doesn't save what was typed first.
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          onClick={() => {
            onChoose(time);
          }}
          className={cn(
            "flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm tabular-nums hover:bg-border/70",
            index === at && "bg-border/70",
          )}
        >
          {time}
        </li>
      ))}
    </ul>
  );
}
