import { useState } from "react";
import { ApiError } from "../../lib/api.js";

function messageOf(error: unknown) {
  if (error instanceof ApiError && error.status < 500) {
    return error.message;
  }
  return "Something went wrong. Try again.";
}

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
        setFailure(messageOf(error));
        setPending(false);
      }
    },
  };
}
