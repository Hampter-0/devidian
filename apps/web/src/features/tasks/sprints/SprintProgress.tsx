import type { Totals } from "./sprint-groups.js";

// In points, or in tasks when none has an estimate.
function measure({ tasks, done, points, donePoints }: Totals) {
  if (points > 0) {
    return { of: points, done: donePoints, unit: "points" };
  }
  return { of: tasks, done, unit: "tasks" };
}

export function SprintProgress({ totals }: { totals: Totals }) {
  const { of, done, unit } = measure(totals);
  if (of === 0) {
    return null;
  }
  const text = `${String(done)} of ${String(of)} ${unit} done`;
  return (
    <span className="flex items-center gap-2 text-xs whitespace-nowrap text-text-muted">
      <span
        role="progressbar"
        aria-label="Sprint progress"
        aria-valuemin={0}
        aria-valuemax={of}
        aria-valuenow={done}
        aria-valuetext={text}
        className="h-1.5 w-24 overflow-hidden rounded-full bg-border"
      >
        <span
          className="block h-full rounded-full bg-success"
          style={{ width: `${String((done / of) * 100)}%` }}
        />
      </span>
      {text}
    </span>
  );
}
