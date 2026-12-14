export const INVITE_COOKIE = "devidian_invite";
const MAX_AGE_SECONDS = 10 * 60;

// Carries the invite through the GitHub round trip; only the auth routes need it.
export function inviteCookie(token: string, secure: boolean) {
  const parts = [
    `${INVITE_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/api/auth",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${String(MAX_AGE_SECONDS)}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function readInviteCookie(cookieHeader: string | null | undefined) {
  for (const part of (cookieHeader ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === INVITE_COOKIE) {
      return decodeURIComponent(value.join("="));
    }
  }
  return undefined;
}
