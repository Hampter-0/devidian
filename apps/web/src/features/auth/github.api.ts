import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const redirectSchema = z.object({ url: z.string() });
const accountsSchema = z.array(z.object({ id: z.string(), providerId: z.string() }));

export type LinkedAccount = z.infer<typeof accountsSchema>[number];

// Better Auth answers with GitHub's authorize URL; the browser has to go there itself.
interface GitHubRedirect {
  callbackURL: string;
  errorCallbackURL: string;
  requestSignUp?: boolean;
}

async function goToGitHub(path: string, body: GitHubRedirect) {
  const response = await apiFetch(path, "POST", { provider: "github", ...body });
  const { url } = redirectSchema.parse(await response.json());
  window.location.assign(url);
}

export function signInWithGitHub(returnTo: string) {
  return goToGitHub("/api/auth/sign-in/social", {
    callbackURL: returnTo,
    errorCallbackURL: "/login",
  });
}

// Only works for a new account while registration is open.
export function registerWithGitHub() {
  return goToGitHub("/api/auth/sign-in/social", {
    callbackURL: "/",
    errorCallbackURL: "/register",
    requestSignUp: true,
  });
}

// GitHub may only create a new account when the invite cookie from this call is present.
export async function joinWithGitHub(token: string) {
  const joinPath = `/join/${encodeURIComponent(token)}`;
  await apiFetch(`/api${joinPath}/github`, "POST");
  await goToGitHub("/api/auth/sign-in/social", {
    callbackURL: "/",
    errorCallbackURL: joinPath,
    requestSignUp: true,
  });
}

export function linkGitHub() {
  return goToGitHub("/api/auth/link-social", {
    callbackURL: "/settings/account",
    errorCallbackURL: "/settings/account",
  });
}

export async function listLinkedAccounts() {
  const response = await apiFetch("/api/auth/list-accounts");
  return accountsSchema.parse(await response.json());
}

export async function unlinkAccount(accountId: string) {
  await apiFetch("/api/auth/unlink-account", "POST", { accountId });
}
