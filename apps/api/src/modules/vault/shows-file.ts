import { sql, type SQL } from "@devidian/db";

type Column = Parameters<typeof sql>[1];

// Whether a note, or an earlier version of one, has a file in its text or on its canvas.
export function showsFile(fileId: unknown, from: { content: Column; canvas: Column }): SQL {
  return sql`(position(${fileId}::text in ${from.content}) > 0
    or position(${fileId}::text in coalesce(${from.canvas}::text, '')) > 0)`;
}
