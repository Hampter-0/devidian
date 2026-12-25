import { createDatabase, sql } from "@devidian/db";
import { parseEnv } from "./config/env.js";
import { backupDirOf } from "./modules/backups/backup-dir.js";
import { createBackupStore } from "./modules/backups/backup-store.js";
import { createPgTools } from "./modules/backups/pg-tools.js";

const env = parseEnv(process.env);
const say = (text: string) => {
  process.stdout.write(`${text}\n`);
};

async function connections() {
  const database = createDatabase(env.DATABASE_URL);
  const rows = await database.db.execute<{ total: number }>(
    sql`select count(*)::int as total from pg_stat_activity
      where datname = current_database() and pid <> pg_backend_pid() and backend_type = 'client backend'`,
  );
  await database.close();
  return [...(rows as Iterable<{ total: number }>)][0]?.total ?? 0;
}

async function empty() {
  const database = createDatabase(env.DATABASE_URL);
  await database.db.transaction(async (tx) => {
    // Without this it tells about every table that goes.
    await tx.execute(sql`set local client_min_messages = warning`);
    await tx.execute(sql`drop schema if exists drizzle cascade`);
    await tx.execute(sql`drop schema public cascade`);
    await tx.execute(sql`create schema public`);
  });
  await database.close();
}

async function main() {
  const store = createBackupStore({
    dataDir: env.DATA_DIR,
    backupDir: backupDirOf(env),
    tools: createPgTools(env.DATABASE_URL),
  });
  const all = await store.list();
  const [, , name] = process.argv;
  if (!name) {
    say("Backups, the newest first:");
    all.forEach((backup) => {
      say(`  ${backup.name}`);
    });
    say("Stop Devidian and run this again with the name of the one to put back.");
    return;
  }
  if (!all.some((backup) => backup.name === name)) {
    throw new Error(`There is no backup called ${name}`);
  }
  if ((await connections()) > 0) {
    throw new Error("Something still uses the database. Stop Devidian first.");
  }
  say("Making a backup of how it is now…");
  const now = await store.make(new Date());
  say(`Putting back ${name}…`);
  try {
    await empty();
    await store.restore(name);
  } catch (error) {
    say(`That went wrong. To go back to how it was, restore ${now.name}.`);
    throw error;
  }
  say("Done. Start Devidian again.");
}

main().catch((error: unknown) => {
  process.stderr.write(`${String(error)}\n`);
  process.exitCode = 1;
});
