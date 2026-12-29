import { pushPageSchema, type AddPushDeviceInput } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function getPush() {
  const response = await apiFetch("/api/push");
  return pushPageSchema.parse(await response.json());
}

export async function savePushDevice(device: AddPushDeviceInput) {
  await apiFetch("/api/push/device", "PUT", device);
}

export async function removePushDevice() {
  await apiFetch("/api/push/device", "DELETE");
}

export async function sendTestPush() {
  await apiFetch("/api/push/test", "POST");
}
