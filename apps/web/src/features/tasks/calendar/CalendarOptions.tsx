import type { Field } from "@devidian/shared";
import { Settings2 } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "../../../components/ui/Button.js";
import { ChoiceMenu } from "../../../components/ui/ChoiceMenu.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { Switch } from "../../../components/ui/Switch.js";
import { useQuietFocusReturn } from "../../../components/ui/use-quiet-focus-return.js";
import type { ListOptionsState } from "../use-list-options.js";
import { colorChoices, colorSource } from "./task-color.js";

interface CalendarOptionsProps {
  options: ListOptionsState;
  myTasks: boolean;
  fields: Field[];
}

// What tasks are coloured by and which days show; kept in this browser.
export function CalendarOptions({ options, myTasks, fields }: CalendarOptionsProps) {
  const quiet = useQuietFocusReturn();
  const { calendar, setCalendar } = options;
  const months = calendar.zoom === "month";
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="sm">
          <Settings2 />
          Options
        </Button>
      </Popover.Trigger>
      <PopoverPanel
        {...quiet}
        aria-label="Calendar options"
        align="end"
        className="z-40 w-76 space-y-4 rounded-lg bg-panel-raised p-4 text-sm"
      >
        <div className="flex items-center justify-between gap-3">
          Colour tasks by
          <ChoiceMenu
            label="Colour tasks by"
            value={colorSource(calendar.color, myTasks, fields)}
            choices={colorChoices(myTasks, fields)}
            onChange={(color) => {
              setCalendar({ color });
            }}
          />
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          Show weekends
          <Switch
            checked={calendar.weekends}
            onCheckedChange={(weekends) => {
              setCalendar({ weekends });
            }}
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span>
            Show tasks on all their days
            {months && (
              <span className="block text-xs text-text-muted">Always on in the month view</span>
            )}
          </span>
          <Switch
            disabled={months}
            checked={months || calendar.spans}
            onCheckedChange={(spans) => {
              setCalendar({ spans });
            }}
          />
        </label>
      </PopoverPanel>
    </Popover.Root>
  );
}
