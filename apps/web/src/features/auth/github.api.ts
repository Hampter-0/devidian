import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const redirectSchema = z.object({ url: z.string() });
const accountsSchema = z.array(z.object({ id: z.string(), providerId: z.string() }));

export type LinkedAccount = z.infer<typeof accountsSchema>[number];

// Better Auth answers with GitHub's authorize URL; the browser has to go there itself.
async function goToGitHub(path: string, callbackURL: string, errorCallbackURL: string) {
  const response = await apiFetch(path, "POST", {
    provider: "github",
    callbackURL,
    errorCallbackURL,
  });
  const { url } = redirectSchema.parse(await response.json());
  window.location.assign(url);
}

export function signInWithGitHub(returnTo: string) {
  return goToGitHub("/api/auth/sign-in/social", returnTo, "/login");
}

export function linkGitHub() {
  return goToGitHub("/api/auth/link-social", "/settings/account", "/settings/account");
}

export async function listLinkedAccounts() {
  const response = await apiFetch("/api/auth/list-accounts");
  return accountsSchema.parse(await response.json());
}

export async function unlinkAccount(accountId: string) {
  await apiFetch("/api/auth/unlink-account", "POST", { accountId });
}
