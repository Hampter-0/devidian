import { updatesSchema } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function getUpdates() {
  return updatesSchema.parse(await (await apiFetch("/api/updates")).json());
}

export async function checkUpdates() {
  return updatesSchema.parse(await (await apiFetch("/api/updates/check", "POST")).json());
}
