import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";

interface MentionOptionProps {
  active: boolean;
  children: ReactNode;
  onPick: () => void;
}

export function MentionOption({ active, children, onPick }: MentionOptionProps) {
  return (
    <li
      ref={(row) => {
        if (active) {
          row?.scrollIntoView({ block: "nearest" });
        }
      }}
      role="option"
      aria-selected={active}
      onMouseDown={(event) => {
        event.preventDefault();
        onPick();
      }}
      className={cn(
        "flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-border/70",
        active && "bg-border/70",
      )}
    >
      {children}
    </li>
  );
}
