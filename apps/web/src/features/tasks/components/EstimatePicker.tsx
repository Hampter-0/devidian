import { ESTIMATE_POINTS } from "@devidian/shared";
import { Gauge } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { estimateLabel } from "../priority-labels.js";

interface EstimatePickerProps {
  estimate: number | null;
  taskRef: string;
  placeholder?: string;
  className?: string;
  onChange: (estimate: number | null) => void;
}

function Shown({ estimate, placeholder }: { estimate: number | null; placeholder: string }) {
  if (estimate === null) {
    return (
      <>
        <Gauge className="size-4 text-text-muted" />
        {placeholder && <span className="text-text-muted">{placeholder}</span>}
      </>
    );
  }
  return (
    <span className="rounded bg-border px-1.5 text-xs tabular-nums">{estimateLabel(estimate)}</span>
  );
}

function triggerLabel(taskRef: string, estimate: number | null) {
  if (estimate === null) {
    return `Estimate for ${taskRef}: none`;
  }
  return `Estimate for ${taskRef}: ${estimateLabel(estimate)}`;
}

export function EstimatePicker(props: EstimatePickerProps) {
  const { estimate, taskRef, placeholder = "", className, onChange } = props;
  return (
    <DropdownMenu
      items={[
        ...ESTIMATE_POINTS.map((points) => ({
          label: estimateLabel(points),
          checked: points === estimate,
          onSelect: () => {
            onChange(points);
          },
        })),
        {
          label: "No estimate",
          checked: estimate === null,
          onSelect: () => {
            onChange(null);
          },
        },
      ]}
      trigger={
        <button
          type="button"
          aria-label={triggerLabel(taskRef, estimate)}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm hover:bg-panel-raised",
            className,
          )}
        >
          <Shown estimate={estimate} placeholder={placeholder} />
        </button>
      }
    />
  );
}
