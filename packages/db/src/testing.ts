import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Database } from "./client.js";
import { defaultMigrationsFolder } from "./migrate.js";
import * as schema from "./schema/index.js";

export async function createTestDatabase() {
  const client = new PGlite();
  const db = drizzle(client, { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: defaultMigrationsFolder });

  return {
    db: db as Database,
    close: () => client.close(),
  };
}
