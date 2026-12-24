import type { Vault } from "@devidian/shared";
import { z } from "zod";

const day = z.iso.date();

// A daily note has its day as its name, such as 2026-12-24.
export function isDay(title: string) {
  return day.safeParse(title).success;
}

// The closest days before and after this one that have a note.
export function daysAround(notes: Vault["notes"], today: string) {
  const days = notes
    .map(({ title }) => title)
    .filter(isDay)
    .sort();
  return {
    before: days.filter((other) => other < today).at(-1),
    after: days.find((other) => other > today),
  };
}
