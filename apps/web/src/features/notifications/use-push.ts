import type { PushPage } from "@devidian/shared";
import { useState } from "react";
import { showToast } from "../../components/ui/toasts.js";
import { isAndroidApp } from "../../lib/android-app.js";
import { getPush, sendTestPush } from "./push.api.js";
import { pushSupport, turnOffPush, turnOnPush } from "./push-device.js";

const NOT_ALLOWED = "Allow notifications for this app in the settings of your phone first.";

// Push on this device, for the settings.
export function usePush(userId: string, initial: PushPage) {
  const [page, setPage] = useState(initial);
  const [support, setSupport] = useState(() => pushSupport(initial));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    setProblem(undefined);
    try {
      await action();
    } catch {
      setProblem(message);
    }
    setSupport(pushSupport(page));
    setBusy(false);
  }

  async function turn(on: boolean) {
    if (!on) {
      await turnOffPush();
    } else if (!(await turnOnPush(userId, page))) {
      // A browser that was refused says so by itself.
      if (isAndroidApp()) {
        setProblem(NOT_ALLOWED);
      }
      return;
    }
    setPage(await getPush());
  }

  return {
    support,
    busy,
    problem,
    on: support === "yes" && page.devices.some(({ current }) => current),
    others: page.devices.filter(({ current }) => !current),
    turn: (on: boolean) => run(() => turn(on), "Could not change push on this device. Try again."),
    test: () =>
      run(async () => {
        await sendTestPush();
        showToast("Test notification sent");
      }, "The test notification could not be delivered. Turn push off and on again."),
  };
}
