import { join } from "node:path";
import type { Env } from "../../config/env.js";

export function backupDirOf({ BACKUP_DIR, DATA_DIR }: Pick<Env, "BACKUP_DIR" | "DATA_DIR">) {
  return BACKUP_DIR ?? join(DATA_DIR, "backups");
}
