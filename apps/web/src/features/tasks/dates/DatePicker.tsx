import { repeatsUntil, type Repeat, type TaskDates } from "@devidian/shared";
import { Clock, Repeat as RepeatIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import {
  durationOf,
  NO_DATES,
  repeatOf,
  withDay,
  withDuration,
  withoutDay,
  withTime,
  type DateChanges,
  type Side,
} from "./date-changes.js";
import { DateInput } from "./DateInput.js";
import { DurationField } from "./DurationField.js";
import { PickerToggle } from "./PickerToggle.js";
import { RepeatFields } from "./RepeatFields.js";
import { TimeInput } from "./TimeInput.js";

interface DatePickerProps {
  dates: TaskDates;
  onChange: (changes: DateChanges) => void;
}

function firstSide({ startDate }: TaskDates): Side {
  if (startDate) {
    return "start";
  }
  return "due";
}

function marks(repeat: Repeat | null, dueDate: string | null) {
  if (!repeat || !dueDate) {
    return undefined;
  }
  return (lastDay: string) => repeatsUntil(repeat, dueDate, lastDay);
}

// Everything about when: both dates with their times, how long it takes and whether it repeats.
export function DatePicker({ dates, onChange }: DatePickerProps) {
  const { startDate, dueDate, startTime, dueTime, repeat } = dates;
  // Which of the two the calendar sets.
  const [side, setSide] = useState<Side>(() => firstSide(dates));
  const [timing, setTiming] = useState(startTime !== null || dueTime !== null);
  const [justTimed, setJustTimed] = useState(false);
  // Typed before there was a day to count from.
  const [wanted, setWanted] = useState<number>();
  const today = todayIsoDate();
  const near = { start: startDate ?? dueDate, due: dueDate ?? startDate }[side];

  function setDay(on: Side, day: string) {
    const changes = withDay(on, day, dates);
    if (wanted && !startDate && !dueDate) {
      Object.assign(changes, withDuration(wanted, { ...dates, ...changes }));
    }
    onChange(changes);
  }

  function choose(day: string) {
    setDay(side, day);
    if (side === "start") {
      setSide("due");
    }
  }

  function clear(on: Side) {
    onChange(withoutDay(on));
  }

  function setDuration(days: number) {
    if (!startDate && !dueDate) {
      setWanted(days);
      return;
    }
    onChange(withDuration(days, dates));
  }

  function setTime(on: Side, time: string | null) {
    if (time) {
      onChange(withTime(on, time, dates, today));
      return;
    }
    onChange({ [`${on}Time`]: null });
  }

  function toggleTimes() {
    setTiming(!timing);
    setJustTimed(!timing);
    if (timing && (startTime ?? dueTime)) {
      onChange({ startTime: null, dueTime: null });
    }
  }

  function toggleRepeat() {
    if (repeat) {
      onChange({ repeat: null });
      return;
    }
    const day = dueDate ?? startDate ?? today;
    onChange({ dueDate: day, repeat: repeatOf("weekly", day, null) });
  }

  return (
    <>
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4">
          <DateInput
            label="Start date"
            value={startDate}
            active={side === "start"}
            today={today}
            onActivate={() => {
              setSide("start");
            }}
            onChange={(day) => {
              setDay("start", day);
            }}
            onClear={() => {
              clear("start");
            }}
          />
          <DateInput
            label="Due date"
            value={dueDate}
            active={side === "due"}
            today={today}
            onActivate={() => {
              setSide("due");
            }}
            onChange={(day) => {
              setDay("due", day);
            }}
            onClear={() => {
              clear("due");
            }}
          />
        </div>
        <DurationField days={durationOf(dates) ?? wanted} onChange={setDuration} />
        {timing && (
          <div className="mb-3 grid grid-cols-2 gap-4">
            <TimeInput
              key={`start-${startTime ?? ""}`}
              label="Start time"
              value={startTime}
              onChange={(time) => {
                setTime("start", time);
              }}
            />
            <TimeInput
              key={`due-${dueTime ?? ""}`}
              label="Due time"
              value={dueTime}
              startsOpen={justTimed && !dueTime}
              onChange={(time) => {
                setJustTimed(false);
                setTime("due", time);
              }}
            />
          </div>
        )}
        <Calendar
          key={near?.slice(0, 7)}
          value={dueDate}
          from={startDate}
          near={near}
          today={today}
          marksUntil={marks(repeat, dueDate)}
          onSelect={choose}
        />
        {repeat && dueDate && (
          <RepeatFields
            repeat={repeat}
            dueDate={dueDate}
            onChange={(next) => {
              onChange({ repeat: next });
            }}
          />
        )}
      </div>
      <div className="flex items-center gap-1 border-t border-border px-4 py-2">
        <PickerToggle label="Add time" icon={Clock} on={timing} onToggle={toggleTimes} />
        <PickerToggle
          label="Set to repeat"
          icon={RepeatIcon}
          on={repeat !== null}
          onToggle={toggleRepeat}
        />
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => {
            setTiming(false);
            setWanted(undefined);
            setSide("due");
            onChange(NO_DATES);
          }}
        >
          Clear
        </Button>
      </div>
    </>
  );
}
