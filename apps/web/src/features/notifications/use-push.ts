import type { PushPage } from "@devidian/shared";
import { useState } from "react";
import { showToast } from "../../components/ui/toasts.js";
import { getPush, sendTestPush } from "./push.api.js";
import { pushSupport, turnOffPush, turnOnPush } from "./push-device.js";

// Push in this browser, for the settings.
export function usePush(userId: string, initial: PushPage) {
  const [page, setPage] = useState(initial);
  const [support, setSupport] = useState(pushSupport);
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
    setSupport(pushSupport());
    setBusy(false);
  }

  async function turn(on: boolean) {
    if (!on) {
      await turnOffPush();
    } else if (!(await turnOnPush(userId, page.publicKey))) {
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
