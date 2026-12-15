import { createAuthMiddleware, isAPIError } from "better-auth/api";
import type { AuthEmails } from "./auth.js";

type NoticeEmails = Pick<AuthEmails, "sendPasswordChanged" | "sendTwoFactorDisabled">;

// Better Auth has no callbacks for these, only for a password reset.
export function securityNotices(emails: NoticeEmails) {
  const notices: Record<string, NoticeEmails[keyof NoticeEmails] | undefined> = {
    "/change-password": emails.sendPasswordChanged,
    "/two-factor/disable": emails.sendTwoFactorDisabled,
  };

  return createAuthMiddleware(async (ctx) => {
    const send = notices[ctx.path];
    const user = ctx.context.session?.user;
    if (!send || !user || isAPIError(ctx.context.returned)) {
      return;
    }
    await send(user);
  });
}
