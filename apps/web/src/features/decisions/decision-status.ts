import type { Poll } from "@devidian/shared";
import type { BadgeTone } from "../../components/ui/Badge.js";

export function chosenOption({ options, outcome }: Poll) {
  return options.find(({ id }) => id === outcome?.optionId);
}

export function statusOf(decision: Poll): { label: string; tone: BadgeTone } {
  if (decision.outcome) {
    return { label: "Decided", tone: "success" };
  }
  if (decision.closed) {
    return { label: "Ready to decide", tone: "warning" };
  }
  return { label: "Voting", tone: "accent" };
}

// The one with the most votes; undefined when nobody voted.
export function leadingOption({ options }: Poll) {
  const [first] = options.toSorted((a, b) => b.votes - a.votes);
  if (!first || first.votes === 0) {
    return undefined;
  }
  return first;
}
