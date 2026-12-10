import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import type { Database } from "./client.js";

// Only correct when running from source; bundled builds pass MIGRATIONS_DIR instead.
export const defaultMigrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

export async function runMigrations(db: Database, migrationsFolder: string) {
  await migrate(db, { migrationsFolder });
}
