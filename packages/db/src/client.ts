import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "./schema/index.js";

// Not tied to postgres-js, so tests can pass an in-memory PGlite database instead.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export function createDatabase(url: string) {
  const client = postgres(url, { max: 10 });
  const db = drizzle(client, { schema, casing: "snake_case" });

  return {
    db: db as Database,
    migrate: (migrationsFolder: string) => migrate(db, { migrationsFolder }),
    close: () => client.end(),
  };
}
