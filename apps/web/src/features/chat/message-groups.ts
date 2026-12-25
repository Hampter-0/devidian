import type { ChatMessage } from "@devidian/shared";
import { addDays, parseIsoDate, toIsoDate } from "../../lib/iso-date.js";

const TOGETHER = 5 * 60 * 1000;

export interface ShownMessage {
  message: ChatMessage;
  // The day it starts, when it is the first of one.
  day?: string;
  // Whether what you haven't read starts here.
  isFirstNew: boolean;
  // Goes on from the one above, so it needs no name.
  follows: boolean;
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const yearFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

// What came after you were last here; left out where nothing counts as new.
export interface NewSince {
  readAt: string;
  // The last message when you came; you saw the ones after it come in.
  until?: string | undefined;
}

export function dayLabel(day: string, today: string) {
  if (day === today) {
    return "Today";
  }
  if (day === addDays(today, -1)) {
    return "Yesterday";
  }
  if (day.slice(0, 4) === today.slice(0, 4)) {
    return dayFormat.format(parseIsoDate(day));
  }
  return yearFormat.format(parseIsoDate(day));
}

const dayOf = ({ createdAt }: ChatMessage) => toIsoDate(new Date(createdAt));

function goesOn(message: ChatMessage, above: ChatMessage) {
  const passed = Date.parse(message.createdAt) - Date.parse(above.createdAt);
  const sameWriter = message.author !== null && message.author.id === above.author?.id;
  return sameWriter && passed < TOGETHER && !above.deleted && !message.deleted;
}

// Messages under the days they were sent on, with where the new ones start.
export function groupMessages(messages: ChatMessage[], userId: string, since?: NewSince) {
  const { readAt = "", until } = since ?? {};
  const isNew = ({ createdAt, author }: ChatMessage) =>
    readAt !== "" &&
    createdAt > readAt &&
    (until === undefined || createdAt <= until) &&
    author?.id !== userId;
  const firstNew = messages.find(isNew);
  return messages.map((message, index): ShownMessage => {
    const above = messages[index - 1];
    const isFirstNew = message === firstNew;
    if (!above || dayOf(above) !== dayOf(message)) {
      return { message, day: dayOf(message), isFirstNew, follows: false };
    }
    return { message, isFirstNew, follows: !isFirstNew && goesOn(message, above) };
  });
}
