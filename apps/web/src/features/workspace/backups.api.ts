import { backupsSchema } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function getBackups() {
  return backupsSchema.parse(await (await apiFetch("/api/backups")).json());
}

export async function startBackup() {
  return backupsSchema.parse(await (await apiFetch("/api/backups", "POST")).json());
}
