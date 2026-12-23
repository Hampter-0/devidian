import type { Task } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Bell, BellOff } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "../../../components/ui/Button.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { ReminderMoments } from "../../../components/ui/ReminderMoments.js";
import { cn } from "../../../lib/cn.js";
import { useReminders } from "../use-reminders.js";

function hint(own: boolean, count: number, time: string) {
  if (own) {
    return `Only for this task. Days are at ${time}.`;
  }
  if (count === 0) {
    return "You get reminders for tasks that are assigned to you. Add a moment to get one here too.";
  }
  return `Your usual moments, at ${time}. A change is only for this task.`;
}

export function ReminderBell({ task, taskRef }: { task: Task; taskRef: string }) {
  const { reminders, failed, change, reset } = useReminders(task);
  if (!reminders) {
    return null;
  }
  const { moments, own, time, mail } = reminders;
  let Icon = Bell;
  if (moments.length === 0) {
    Icon = BellOff;
  }
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          title="Reminders"
          aria-label={`Reminders for ${taskRef}, ${String(moments.length)} set`}
          className={cn("size-7", own && moments.length > 0 && "text-obsidian-300")}
        >
          <Icon />
        </Button>
      </Popover.Trigger>
      <PopoverPanel aria-label={`Reminders for ${taskRef}`} className="w-80 p-4">
        <p className="text-sm font-medium">Remind me</p>
        <p className="mt-0.5 mb-2 text-xs text-text-muted">{hint(own, moments.length, time)}</p>
        {failed && (
          <p role="alert" className="text-xs text-danger">
            Could not save the reminders. Try again.
          </p>
        )}
        <ReminderMoments moments={moments} mail={mail} onChange={(next) => void change(next)} />
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
          <Link
            to="/settings/notifications"
            className="text-text-muted hover:text-text hover:underline"
          >
            Change my usual moments
          </Link>
          {own && (
            <button
              type="button"
              onClick={() => void reset()}
              className="cursor-pointer text-obsidian-300 hover:underline"
            >
              Use my usual moments
            </button>
          )}
        </div>
      </PopoverPanel>
    </Popover.Root>
  );
}
