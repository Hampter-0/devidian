import {
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/browser";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const BASE = "/api/auth/passkey";

const passkeySchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  createdAt: z.coerce.date(),
});

export type Passkey = z.infer<typeof passkeySchema>;

export const passkeyName = ({ name }: Passkey) => name ?? "Passkey";

export async function listPasskeys() {
  const response = await apiFetch(`${BASE}/list-user-passkeys`);
  return z.array(passkeySchema).parse(await response.json());
}

export async function addPasskey(name: string) {
  const response = await apiFetch(`${BASE}/generate-register-options`);
  const optionsJSON = (await response.json()) as PublicKeyCredentialCreationOptionsJSON;
  const answer = await startRegistration({ optionsJSON });
  await apiFetch(`${BASE}/verify-registration`, "POST", { response: answer, name });
}

export async function renamePasskey(id: string, name: string) {
  await apiFetch(`${BASE}/update-passkey`, "POST", { id, name });
}

export async function removePasskey(id: string) {
  await apiFetch(`${BASE}/delete-passkey`, "POST", { id });
}
