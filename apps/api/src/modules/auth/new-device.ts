import { isAPIError } from "better-auth/api";
import type { KnownDevices } from "../sessions/sessions.repository.js";
import type { AuthEmails } from "./auth.js";
import type { AuthHookContext } from "./hook-context.js";

const DEVICE_COOKIE = "device";
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

// Remembers each browser with a signed cookie and emails you when a new one signs in.
export function newDeviceNotice(devices: KnownDevices, emails: Pick<AuthEmails, "sendNewSignIn">) {
  return async (ctx: AuthHookContext) => {
    const created = ctx.context.newSession;
    if (!created || isAPIError(ctx.context.returned)) {
      return;
    }
    // With two-step verification the plugin drops this session; the verified one follows.
    if (ctx.path === "/sign-in/email" && created.user.twoFactorEnabled) {
      return;
    }
    const cookie = ctx.context.createAuthCookie(DEVICE_COOKIE, { maxAge: ONE_YEAR_SECONDS });
    const deviceId = await ctx.getSignedCookie(cookie.name, ctx.context.secret);
    const userId = created.user.id;
    if (deviceId && (await devices.isKnown(userId, deviceId))) {
      return;
    }
    const firstSignIn = !(await devices.hasAny(userId));
    const newId = await devices.add(userId);
    await ctx.setSignedCookie(cookie.name, newId, ctx.context.secret, cookie.attributes);
    if (!firstSignIn) {
      await emails.sendNewSignIn(created.user, created.session);
    }
  };
}
