import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

export function createDatabase(url: string) {
  const client = postgres(url, { max: 10 });
  const db = drizzle(client);

  return {
    db,
    close: () => client.end(),
  };
}

export type Database = ReturnType<typeof createDatabase>["db"];
