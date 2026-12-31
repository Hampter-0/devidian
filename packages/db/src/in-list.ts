import { inArray as inShortList, is, sql, type SQL } from "drizzle-orm";
import { PgUUID } from "drizzle-orm/pg-core";

const LONG = 100;

function longList(column: unknown, values: unknown): SQL | undefined {
  if (!is(column, PgUUID) || !Array.isArray(values) || values.length <= LONG) {
    return undefined;
  }
  return sql`${column} = any(${`{${values.join(",")}}`}::uuid[])`;
}

// Sends a long list of ids as one value. One by one they are slow to read for Postgres, which
// takes no more than 65,535 of them.
export const inArray: typeof inShortList = (...[column, values]: [unknown, unknown]) =>
  longList(column, values) ??
  (inShortList as (column: unknown, values: unknown) => SQL)(column, values);
