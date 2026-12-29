import type { Poll } from "@devidian/shared";
import { useState } from "react";
import { ApiError } from "../../../lib/api.js";
import { showProblem } from "../toasts.js";

// Runs one change at a time and hands on the poll as it is after that.
export function usePollChanges(onChanged: (poll: Poll) => void) {
  const [busy, setBusy] = useState(false);
  return {
    busy,
    // Resolves with whether it worked.
    run: async (work: () => Promise<Poll>) => {
      setBusy(true);
      try {
        onChanged(await work());
        return true;
      } catch (error) {
        let message = "Something went wrong. Try again.";
        if (error instanceof ApiError && error.status < 500) {
          message = `${error.message}.`;
        }
        showProblem(message);
        return false;
      } finally {
        setBusy(false);
      }
    },
  };
}

// The options you vote for after a click on one of them.
export function votesAfter({ mine, multiple }: Poll, optionId: string) {
  if (mine.includes(optionId)) {
    return mine.filter((id) => id !== optionId);
  }
  if (!multiple) {
    return [optionId];
  }
  return [...mine, optionId];
}
