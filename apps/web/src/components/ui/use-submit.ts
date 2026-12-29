import { useState } from "react";
import { reasonOf } from "../../lib/api.js";

// Runs what a dialog is for and closes it, or says why that didn't work.
export function useSubmit(onDone: () => void) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();
  return {
    pending,
    failure,
    submit: async (action: () => Promise<void>) => {
      setPending(true);
      setFailure(undefined);
      try {
        await action();
        onDone();
      } catch (error) {
        setFailure(reasonOf(error));
        setPending(false);
      }
    },
  };
}
