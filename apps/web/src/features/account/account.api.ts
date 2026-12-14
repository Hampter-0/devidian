import type { UpdateProfileInput } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "../auth/session.api.js";

// The signed-in user is cached for the whole app, so every change here refreshes it.
async function thenRefresh(request: Promise<Response>) {
  await request;
  clearSessionCache();
}

export function updateProfile(input: UpdateProfileInput) {
  return thenRefresh(apiFetch("/api/account/profile", "PATCH", input));
}

export function uploadAvatar(file: File) {
  return thenRefresh(apiFetch("/api/account/avatar", "PUT", file));
}

export function removeAvatar() {
  return thenRefresh(apiFetch("/api/account/avatar", "DELETE"));
}
