import type { SessionUser } from "@devidian/shared";

// Only the owner may hand out the admin role.
export function roleOptions(actor: SessionUser) {
  const options = [{ value: "member", label: "Member" }];
  if (actor.role === "owner") {
    options.push({ value: "admin", label: "Admin" });
  }
  return options;
}
