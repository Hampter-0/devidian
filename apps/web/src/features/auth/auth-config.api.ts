import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const authConfigSchema = z.object({ github: z.boolean() });

export type AuthConfig = z.infer<typeof authConfigSchema>;

let cached: AuthConfig | undefined;

export async function getAuthConfig() {
  if (cached) {
    return cached;
  }
  const response = await apiFetch("/api/config");
  cached = authConfigSchema.parse(await response.json());
  return cached;
}

export function clearAuthConfigCache() {
  cached = undefined;
}
