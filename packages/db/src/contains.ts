import { sql, type SQLWrapper } from "drizzle-orm";

// Whether the text is in there, in capitals or not. A few times faster than `ilike` on long texts;
// after `***=` nothing in it has a meaning of its own.
export function contains(column: SQLWrapper, text: string) {
  return sql`${column} ~* ${`***=${text}`}`;
}
