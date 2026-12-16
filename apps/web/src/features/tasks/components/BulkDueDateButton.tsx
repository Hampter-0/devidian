import { Popover } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Calendar } from "../../../components/ui/Calendar.js";
import { todayIsoDate } from "../../../lib/iso-date.js";

interface BulkDueDateButtonProps {
  trigger: ReactNode;
  onChange: (dueDate: string) => void;
}

// A calendar that sets one due date on all picked tasks.
export function BulkDueDateButton({ trigger, onChange }: BulkDueDateButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={10}
          aria-label="Pick a due date for the selected tasks"
          className="z-50 w-72 rounded-xl border border-border bg-panel p-3 shadow-xl shadow-black/40"
        >
          <Calendar
            value={null}
            today={todayIsoDate()}
            onSelect={(dueDate) => {
              setOpen(false);
              onChange(dueDate);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
