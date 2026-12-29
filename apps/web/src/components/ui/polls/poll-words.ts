import type { Poll } from "@devidian/shared";

const MOMENT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function voterLabel(count: number) {
  if (count === 0) {
    return "No votes yet";
  }
  if (count === 1) {
    return "1 person voted";
  }
  return `${String(count)} people voted`;
}

// How it works and until when, as far as that is something to know.
export function pollRules({ multiple, anonymous, closed, closesAt }: Poll) {
  const rules: string[] = [];
  if (closed) {
    rules.push("Voting has ended");
  }
  if (!closed && multiple) {
    rules.push("Pick more than one");
  }
  if (anonymous) {
    rules.push("Anonymous");
  }
  if (!closed && closesAt) {
    rules.push(`Ends ${MOMENT.format(new Date(closesAt))}`);
  }
  return rules;
}
