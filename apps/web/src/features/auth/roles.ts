import type { SessionUser } from "@devidian/shared";

export function isAdmin(user: SessionUser) {
  return user.role === "owner" || user.role === "admin";
}
