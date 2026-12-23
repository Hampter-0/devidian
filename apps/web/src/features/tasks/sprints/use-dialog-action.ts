import { useState } from "react";
import { ApiError } from "../../../lib/api.js";

// Runs what a dialog confirms; it closes when that works and says what went wrong otherwise.
export function useDialogAction(onDone: () => void) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function run(action: () => Promise<void>) {
    setPending(true);
    setFailure(undefined);
    try {
      await action();
      onDone();
    } catch (error) {
      setFailure("Something went wrong. Try again.");
      if (error instanceof ApiError) {
        setFailure(error.message);
      }
    }
    setPending(false);
  }

  return { pending, failure, run };
}
