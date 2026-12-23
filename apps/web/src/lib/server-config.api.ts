import { z } from "zod";
import { apiFetch } from "./api.js";

const serverConfigSchema = z.object({ github: z.boolean(), maxUploadMb: z.number() });

export type ServerConfig = z.infer<typeof serverConfigSchema>;

let cached: ServerConfig | undefined;

export async function getServerConfig() {
  if (cached) {
    return cached;
  }
  const response = await apiFetch("/api/config");
  cached = serverConfigSchema.parse(await response.json());
  return cached;
}

export function clearServerConfigCache() {
  cached = undefined;
}
