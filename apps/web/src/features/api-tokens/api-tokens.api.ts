import { apiTokensSchema, createdApiTokenSchema, type CreateApiTokenInput } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function listApiTokens() {
  const response = await apiFetch("/api/api-tokens");
  return apiTokensSchema.parse(await response.json());
}

export async function createApiToken(input: CreateApiTokenInput) {
  const response = await apiFetch("/api/api-tokens", "POST", input);
  return createdApiTokenSchema.parse(await response.json());
}

export async function deleteApiToken(id: string) {
  await apiFetch(`/api/api-tokens/${id}`, "DELETE");
}
