import type { InvitePreview } from "@devidian/shared";

// GitHub sign-up comes back with ?error=... when the invite didn't allow it.
export function joinErrorMessage(error: string | undefined, invite: InvitePreview) {
  if (!error) {
    return undefined;
  }
  if (invite.email) {
    return `GitHub didn't give us ${invite.email} as a verified email. Join with a password below, or ask for an invite for your GitHub email.`;
  }
  return "Joining with GitHub didn't work. Try again, or join with a password below.";
}
