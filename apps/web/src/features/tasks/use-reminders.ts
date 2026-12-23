import type { ReminderMoment, Task, TaskReminders } from "@devidian/shared";
import { useCallback, useEffect, useState } from "react";
import { getReminders, resetReminders, setReminders } from "./reminders.api.js";

// When you get reminded of a task. Your usual moments come and go with being assigned.
export function useReminders({ id, assignees }: Task) {
  const [reminders, set] = useState<TaskReminders>();
  const [failed, setFailed] = useState(false);
  const people = assignees.map((person) => person.id).join(" ");

  const load = useCallback(async (request: () => Promise<TaskReminders>) => {
    setFailed(false);
    try {
      set(await request());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    let current = true;
    getReminders(id)
      .then((found) => {
        if (current) {
          set(found);
        }
      })
      .catch(() => {
        // The bell just doesn't show then.
      });
    return () => {
      current = false;
    };
  }, [id, people]);

  return {
    reminders,
    failed,
    change: (moments: ReminderMoment[]) => {
      set(reminders && { ...reminders, moments, own: true });
      return load(() => setReminders(id, moments));
    },
    reset: () => load(() => resetReminders(id)),
  };
}
