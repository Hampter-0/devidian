import { and, ilike, or, type SQL } from "@devidian/db";

type Searched = Parameters<typeof ilike>[0];

export interface Page {
  limit: number;
  offset: number;
}

export function pattern(word: string) {
  return `%${word.replace(/[\\%_]/g, "\\$&")}%`;
}

// Every word has to be in one of these, in any order.
export function hasAll(words: string[], columns: Searched[], elsewhere?: (word: string) => SQL) {
  return and(
    ...words.map((word) =>
      or(...columns.map((column) => ilike(column, pattern(word))), elsewhere?.(word)),
    ),
  );
}
