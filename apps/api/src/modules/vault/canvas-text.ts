import { note, sql } from "@devidian/db";

// Everything that is written on the canvas of a note, to search in.
export const canvasText = sql<string>`coalesce(jsonb_path_query_array(${note.canvas}, 'strict $.**.text')::text, '')`;
