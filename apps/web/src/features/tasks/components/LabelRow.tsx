import type { Label } from "@devidian/shared";
import { Check, Pencil } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface LabelRowProps {
  label: Label;
  picked: boolean;
  onToggle: () => void;
  onEdit?: () => void;
}

export function LabelRow({ label, picked, onToggle, onEdit }: LabelRowProps) {
  return (
    <div className="group/label flex items-center rounded-md hover:bg-border/70">
      <button
        type="button"
        aria-pressed={picked}
        onClick={onToggle}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2.5 py-2 text-sm text-text"
      >
        <span
          aria-hidden
          className="size-3 shrink-0 rounded-[3px]"
          style={{ backgroundColor: label.color }}
        />
        <span className="flex-1 truncate text-left">{label.name}</span>
        <Check className={cn("size-4 text-obsidian-500", !picked && "invisible")} />
      </button>
      {onEdit && (
        <button
          type="button"
          aria-label={`Edit label ${label.name}`}
          onClick={onEdit}
          className="mr-1 cursor-pointer rounded p-1 text-text-muted opacity-0 group-hover/label:opacity-100 hover:text-text focus-visible:opacity-100"
        >
          <Pencil className="size-3.5" />
        </button>
      )}
    </div>
  );
}
