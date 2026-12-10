import { sessionUserSchema, type SessionUser, type SignInInput } from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const sessionResponseSchema = z.object({ user: sessionUserSchema }).nullable();

// Only a signed-in user is cached; "signed out" is always rechecked so a fresh sign-in is seen.
let cachedUser: SessionUser | undefined;

export async function getSessionUser() {
  if (cachedUser) {
    return cachedUser;
  }
  const response = await apiFetch("/api/auth/get-session");
  const session = sessionResponseSchema.parse(await response.json());
  cachedUser = session?.user;
  return cachedUser;
}

export async function signIn(input: SignInInput) {
  cachedUser = undefined;
  await apiFetch("/api/auth/sign-in/email", "POST", input);
}

export async function signOut() {
  cachedUser = undefined;
  await apiFetch("/api/auth/sign-out", "POST", {});
}

export function clearSessionCache() {
  cachedUser = undefined;
}
