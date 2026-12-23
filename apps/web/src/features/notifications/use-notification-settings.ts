import type { NotificationChangesInput, NotificationSettingsPage } from "@devidian/shared";
import { withChanges } from "@devidian/shared";
import { useRef, useState } from "react";
import { showToast } from "../../components/ui/toasts.js";
import {
  changeNotificationSettings,
  resetNotificationSettings,
  type SettingsScope,
} from "./notification-settings.api.js";

// Saves every change right away and puts it back when that fails.
export function useNotificationSettings(scope: SettingsScope, initial: NotificationSettingsPage) {
  const [page, setPage] = useState(initial);
  const [failed, setFailed] = useState(false);
  const saved = useRef(initial);
  const lastRequest = useRef(0);

  async function save(message: string, request: () => Promise<NotificationSettingsPage>) {
    lastRequest.current += 1;
    const current = lastRequest.current;
    setFailed(false);
    try {
      const next = await request();
      if (current === lastRequest.current) {
        saved.current = next;
        setPage(next);
        showToast(message);
      }
    } catch {
      setPage(saved.current);
      setFailed(true);
    }
  }

  return {
    page,
    failed,
    change: (changes: NotificationChangesInput) => {
      setPage({ ...page, settings: withChanges(page.settings, changes), changed: true });
      return save("Notification settings saved", () => changeNotificationSettings(scope, changes));
    },
    reset: () => save("Notification settings reset", () => resetNotificationSettings(scope)),
  };
}
