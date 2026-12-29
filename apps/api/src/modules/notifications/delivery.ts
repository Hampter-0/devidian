import type { Channels } from "@devidian/shared";

// Where a notification goes, and when.
export interface Delivery {
  inApp: boolean;
  emailAt: Date | null;
  pushAt: Date | null;
}

// Who is looking at it already reads it in this time, and then gets no push.
const PUSH_WAIT = 5000;

function when(wanted: boolean, at: Date) {
  if (!wanted) {
    return null;
  }
  return at;
}

export function deliveryOf(
  { app, email, push }: Channels,
  now: Date,
  emailAt: Date = now,
): Delivery {
  return {
    inApp: app,
    emailAt: when(email, emailAt),
    pushAt: when(push, new Date(now.getTime() + PUSH_WAIT)),
  };
}

export const goesSomewhere = ({ inApp, emailAt, pushAt }: Delivery) =>
  inApp || emailAt !== null || pushAt !== null;
