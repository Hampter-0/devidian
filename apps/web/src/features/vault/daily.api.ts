import { noteSchema, type LocalMoment, type VaultSettings } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function openDaily(base: string, moment: LocalMoment) {
  const response = await apiFetch(`${base}/daily`, "POST", moment);
  return noteSchema.parse(await response.json());
}

export async function saveVaultSettings(base: string, settings: VaultSettings) {
  await apiFetch(`${base}/settings`, "PUT", settings);
}
