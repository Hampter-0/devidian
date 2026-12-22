import { useEffect, useRef } from "react";
import { cn } from "../../../lib/cn.js";
import type { TextCommand } from "./commands.js";

interface CommandListProps {
  commands: TextCommand[];
  active: number;
  onPick: (command: TextCommand) => void;
}

// The / menu; the editor keeps the focus, so arrows and Enter arrive through it.
export function CommandList({ commands, active, onPick }: CommandListProps) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <ul ref={list} role="listbox" aria-label="Insert" className="max-h-80 overflow-y-auto p-1">
      {commands.map((command, index) => (
        <li
          key={command.label}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(command);
          }}
          className={cn(
            "relative flex h-8 cursor-pointer items-center gap-3 rounded-md px-3 text-sm hover:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted",
            index === active && "bg-border/70",
            index > 0 &&
              commands[index - 1]?.group !== command.group &&
              "mt-2.5 before:absolute before:inset-x-0 before:-top-1.5 before:h-px before:bg-border",
          )}
        >
          {command.icon}
          {command.label}
        </li>
      ))}
    </ul>
  );
}
