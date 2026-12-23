import { Tooltip } from "../../../components/ui/Tooltip.js";
import type { Mark } from "./task-color.js";

const MOST = 4;

// A task's labels and options as small squares, with their names under the pointer.
export function TaskMarks({ marks }: { marks: Mark[] }) {
  if (marks.length === 0) {
    return null;
  }
  return (
    <Tooltip
      content={
        <span className="block space-y-0.5">
          {marks.map(({ id, name }) => (
            <span key={id} className="block">
              {name}
            </span>
          ))}
        </span>
      }
    >
      <span
        role="img"
        aria-label={marks.map(({ name }) => name).join(", ")}
        className="relative z-10 flex shrink-0 gap-0.5"
      >
        {marks.slice(0, MOST).map(({ id, color }) => (
          <span
            key={id}
            className="size-2.5 rounded-[3px] border border-black/60"
            style={{ backgroundColor: color }}
          />
        ))}
      </span>
    </Tooltip>
  );
}
