import type { Label } from "@devidian/shared";
import { Plus, Tag } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { LabelChips } from "./LabelChips.js";
import { LabelMenu } from "./LabelMenu.js";
import { PEOPLE_POPOVER } from "./PeopleList.js";

// Chips are buttons enough; only the empty state gets its own hover block.
const EMPTY = "px-1.5 text-text-muted hover:bg-panel-raised hover:text-text";

interface LabelPickerProps {
  picked: Label[];
  taskRef: string;
  projectKey: string;
  // Shows this many chips on the button.
  max?: number;
  placeholder?: ReactNode;
  // A plus after the chips, so it is clear more labels can go on.
  showAdd?: boolean;
  wrap?: boolean;
  className?: string;
  onChange: (labelIds: string[]) => void;
}

type ShownProps = Pick<LabelPickerProps, "picked" | "max" | "placeholder" | "showAdd" | "wrap">;

function Shown({ picked, max, placeholder, showAdd = false, wrap = false }: ShownProps) {
  if (picked.length > 0) {
    return (
      <>
        <LabelChips labels={picked} max={max} wrap={wrap} />
        {showAdd && (
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed border-text-muted/60 text-text-muted hover:border-text hover:text-text">
            <Plus className="size-3.5" />
          </span>
        )}
      </>
    );
  }
  return (
    <>
      <Tag className="size-4 shrink-0" />
      {placeholder}
    </>
  );
}

function pickerLabel(taskRef: string, picked: Label[]) {
  if (picked.length === 0) {
    return `Add labels to ${taskRef}`;
  }
  return `Labels for ${taskRef}: ${picked.map((label) => label.name).join(", ")}`;
}

export function LabelPicker(props: LabelPickerProps) {
  const { picked, taskRef, max, placeholder, showAdd, wrap, className, onChange } = props;
  const labels = useTaskListContext().labelsFor(props.projectKey);
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={pickerLabel(taskRef, picked)}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-2 rounded-md text-sm",
            picked.length === 0 && EMPTY,
            picked.length > 0 && "[&_[data-chip]:hover]:brightness-125",
            className,
          )}
        >
          <Shown
            picked={picked}
            max={max}
            placeholder={placeholder}
            showAdd={showAdd}
            wrap={wrap}
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          aria-label={`Labels for ${taskRef}`}
          className={PEOPLE_POPOVER}
        >
          <LabelMenu picked={picked} labels={labels} onChange={onChange} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
