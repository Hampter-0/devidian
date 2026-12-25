interface SkippedListProps {
  items: { what: string; reason: string }[];
}

const SHOWN = 100;

// What an import left out, and why.
export function SkippedList({ items }: SkippedListProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Left out ({items.length})</p>
      <ul
        aria-label="Left out"
        className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border bg-panel-raised p-3 text-sm"
      >
        {items.slice(0, SHOWN).map(({ what, reason }, index) => (
          <li key={index} className="break-words">
            {what} <span className="text-text-muted">— {reason}</span>
          </li>
        ))}
        {items.length > SHOWN && (
          <li className="text-text-muted">and {items.length - SHOWN} more</li>
        )}
      </ul>
    </div>
  );
}
