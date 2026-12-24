import { searchResultsSchema } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function searchAll(query: string) {
  const params = new URLSearchParams({ q: query });
  return searchResultsSchema.parse(await (await apiFetch(`/api/search?${params}`)).json());
}
