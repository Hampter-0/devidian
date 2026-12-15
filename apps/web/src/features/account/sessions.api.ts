import { activeSessionSchema } from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

export async function listSessions() {
  const response = await apiFetch("/api/account/sessions");
  return z.array(activeSessionSchema).parse(await response.json());
}

export async function signOutSession(id: string) {
  await apiFetch(`/api/account/sessions/${encodeURIComponent(id)}`, "DELETE");
}

export async function signOutOtherSessions() {
  await apiFetch("/api/account/sessions/sign-out-others", "POST", {});
}
