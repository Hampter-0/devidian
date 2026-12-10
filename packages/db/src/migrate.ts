import { fileURLToPath } from "node:url";

// Only correct when running from source; bundled builds pass MIGRATIONS_DIR instead.
export const defaultMigrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));
