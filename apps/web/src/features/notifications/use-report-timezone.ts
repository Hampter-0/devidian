import type { SessionUser } from "@devidian/shared";
import { useEffect } from "react";
import { reportTimezone } from "./notification-settings.api.js";

// Reminders come by the clock of the browser, unless the profile says otherwise.
export function useReportTimezone({ id, timezone }: SessionUser) {
  useEffect(() => {
    if (timezone) {
      return;
    }
    reportTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone).catch(() => {
      // The next visit tries again.
    });
  }, [id, timezone]);
}
