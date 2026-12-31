import { and, contains, or, type SQL } from "@devidian/db";

type Searched = Parameters<typeof contains>[0];

export interface Page {
  limit: number;
  offset: number;
}

// Every word has to be in one of these, in any order.
export function hasAll(words: string[], columns: Searched[], elsewhere?: (word: string) => SQL) {
  return and(
    ...words.map((word) =>
      or(...columns.map((column) => contains(column, word)), elsewhere?.(word)),
    ),
  );
}
