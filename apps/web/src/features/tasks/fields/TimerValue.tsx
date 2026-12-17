import type { Field, TimerValue as Timer } from "@devidian/shared";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { formatTimer, timerSeconds } from "./field-format.js";

interface TimerValueProps {
  field: Field;
  value: Timer | undefined;
  label: string;
  onChange: (value: Timer) => void;
}

// Ticks once a second while the timer runs.
function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [running]);
  return now;
}

function toggled(value: Timer | undefined): Timer {
  const current = value ?? { seconds: 0, startedAt: null };
  if (current.startedAt) {
    return { seconds: timerSeconds(current), startedAt: null };
  }
  return { seconds: current.seconds, startedAt: new Date().toISOString() };
}

export function TimerValue({ field, value, label, onChange }: TimerValueProps) {
  const running = Boolean(value?.startedAt);
  const now = useNow(running);
  let seconds = 0;
  if (value) {
    seconds = timerSeconds(value, now);
  }
  let action = `Start ${label}`;
  let Icon = Play;
  if (running) {
    action = `Stop ${label}`;
    Icon = Pause;
  }
  return (
    <button
      type="button"
      aria-label={action}
      onClick={() => {
        onChange(toggled(value));
      }}
      className="flex h-8 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-sm tabular-nums hover:bg-panel-raised"
    >
      <Icon className="size-3.5 shrink-0 text-text-muted" />
      {formatTimer(seconds, field.config.timerFormat)}
    </button>
  );
}
