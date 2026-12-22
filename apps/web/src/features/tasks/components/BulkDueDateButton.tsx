import type { TaskDates } from "@devidian/shared";
import { Popover } from "radix-ui";
import { useState, type ReactNode } from "react";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { NO_DATES, type DateChanges } from "../dates/date-changes.js";
import { DatePicker } from "../dates/DatePicker.js";

interface BulkDueDateButtonProps {
  trigger: ReactNode;
  onChange: (changes: DateChanges) => void;
}

// Sets the same dates on all picked tasks; starts out empty, as they can all differ.
export function BulkDueDateButton({ trigger, onChange }: BulkDueDateButtonProps) {
  const [dates, setDates] = useState<TaskDates>(NO_DATES);

  return (
    <Popover.Root
      onOpenChange={() => {
        setDates(NO_DATES);
      }}
    >
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <PopoverPanel
        side="top"
        align="center"
        sideOffset={10}
        aria-label="Pick a due date for the selected tasks"
        className="w-70"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
      >
        <DatePicker
          dates={dates}
          onChange={(changes) => {
            setDates({ ...dates, ...changes });
            onChange(changes);
          }}
        />
      </PopoverPanel>
    </Popover.Root>
  );
}
