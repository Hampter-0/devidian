import { cn } from "../../../lib/cn.js";

// A line across the messages, for a new day or where the new ones start.
export function MessageDivider({ label, isNew = false }: { label: string; isNew?: boolean }) {
  const line = cn("h-px flex-1 bg-border", isNew && "bg-obsidian-500/60");
  return (
    <div role="separator" aria-label={label} className="flex items-center gap-3 px-4 pt-4 md:px-6">
      <span className={line} />
      <span className={cn("text-xs font-medium text-text-muted", isNew && "text-obsidian-300")}>
        {label}
      </span>
      <span className={line} />
    </div>
  );
}
