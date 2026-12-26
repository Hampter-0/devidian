// The words between keys, which aren't keys themselves.
const BETWEEN = new Set(["or", "+", "click", "drag"]);

export function KeyCaps({ keys }: { keys: string }) {
  return (
    <kbd className="flex flex-wrap items-center gap-1 font-sans text-xs">
      {keys.split(/\s+/).map((key, index) => {
        if (BETWEEN.has(key)) {
          return (
            <span key={index} className="text-text-muted">
              {key}
            </span>
          );
        }
        return (
          <span
            key={index}
            className="min-w-5 rounded border border-border bg-panel-raised px-1.5 py-0.5 text-center"
          >
            {key.replace(",", "")}
          </span>
        );
      })}
    </kbd>
  );
}
