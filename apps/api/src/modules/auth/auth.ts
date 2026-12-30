import { APP_NAME, PASSWORD_MIN_LENGTH } from "@devidian/shared";
import {
  account,
  passkey as passkeyTable,
  session,
  twoFactor,
  user,
  verification,
  type Database,
} from "@devidian/db";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware } from "better-auth/api";
import type { Env } from "../../config/env.js";
import { readInviteCookie } from "../members/invite-cookie.js";
import type { InviteSignUp } from "../members/invite-sign-up.js";
import { createTwoFactorRepository } from "../two-factor/two-factor.repository.js";
import type { KnownDevices } from "../sessions/sessions.repository.js";
import { newDeviceNotice } from "./new-device.js";
import { securityNotices } from "./security-notices.js";
import { twoFactorPlugin } from "./two-factor.js";

const VITE_DEV_ORIGIN = "http://localhost:5173";

export function trustedOrigins(env: Env) {
  if (env.NODE_ENV === "development") {
    return [env.APP_URL, VITE_DEV_ORIGIN];
  }
  return [env.APP_URL];
}

export const RESET_TOKEN_TTL_SECONDS = 60 * 60;
export const EMAIL_CHANGE_TTL_SECONDS = 60 * 60;

export interface AuthEmails {
  sendResetPassword: (user: AuthEmailUser, token: string) => Promise<void>;
  sendPasswordChanged: (user: AuthEmailUser) => Promise<void>;
  sendConfirmNewEmail: (user: AuthEmailUser, url: string) => Promise<void>;
  sendEmailChangeRequested: (user: AuthEmailUser, newEmail: string) => Promise<void>;
  sendTwoFactorCode: (user: AuthEmailUser, code: string) => Promise<void>;
  sendTwoFactorDisabled: (user: AuthEmailUser) => Promise<void>;
  sendPasskeyAdded: (user: AuthEmailUser) => Promise<void>;
  sendPasskeyRemoved: (user: AuthEmailUser) => Promise<void>;
  sendApiTokenCreated: (user: AuthEmailUser, tokenName: string) => Promise<void>;
  sendNewSignIn: (user: AuthEmailUser, session: SignInDetails) => Promise<void>;
}

export interface AuthEmailUser {
  name: string;
  email: string;
  timezone?: string | null;
}

export interface SignInDetails {
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: Date;
}

function socialProviders(env: Env) {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return {};
  }
  return {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      // New people join by invite, so GitHub sign-in only works for existing accounts.
      disableImplicitSignUp: true,
    },
  };
}

interface CookieContext {
  headers?: Headers;
}

function inviteToken(context: CookieContext | null | undefined) {
  return readInviteCookie(context?.headers?.get("cookie"));
}

function afterHooks(emails: AuthEmails, devices: KnownDevices) {
  const notices = securityNotices(emails);
  const newDevice = newDeviceNotice(devices, emails);
  return createAuthMiddleware(async (ctx) => {
    await notices(ctx);
    await newDevice(ctx);
  });
}

export function createAuth(
  db: Database,
  env: Env,
  emails: AuthEmails,
  invites: InviteSignUp,
  devices: KnownDevices,
) {
  const auth = betterAuth({
    appName: APP_NAME,
    baseURL: env.APP_URL,
    basePath: "/api/auth",
    secret: env.AUTH_SECRET,
    trustedOrigins: trustedOrigins(env),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification, twoFactor, passkey: passkeyTable },
    }),
    // Changing email goes through POST /api/account/email, which checks your password first.
    disabledPaths: ["/change-email"],
    emailVerification: {
      expiresIn: EMAIL_CHANGE_TTL_SECONDS,
      sendVerificationEmail: ({ user, url }) => emails.sendConfirmNewEmail(user, url),
    },
    user: {
      changeEmail: { enabled: true },
      additionalFields: {
        role: { type: "string", input: false, defaultValue: "member" },
        mustChangePassword: { type: "boolean", input: false, defaultValue: false },
        timezone: { type: "string", input: false, required: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          // Only sign-ups through Better Auth (GitHub) have a context; Devidian's own skip this.
          before: async (user, context) => {
            if (!context) {
              return undefined;
            }
            const role = await invites.claim(inviteToken(context), user);
            if (!role) {
              return false;
            }
            return { data: { ...user, role } };
          },
          after: async (user, context) => {
            if (context) {
              await invites.joinTeams(inviteToken(context), user.id);
            }
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      // Accounts are created by the setup wizard and by invites, never by open sign-up.
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      resetPasswordTokenExpiresIn: RESET_TOKEN_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => emails.sendResetPassword(user, token),
      onPasswordReset: ({ user }) => emails.sendPasswordChanged(user),
    },
    hooks: { after: afterHooks(emails, devices) },
    plugins: [
      twoFactorPlugin(emails),
      // It replaces both the password and the code, so the device has to check who holds it.
      passkey({
        rpName: APP_NAME,
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
      }),
    ],
    socialProviders: socialProviders(env),
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["github"],
        // Lets people link a GitHub account with another email from Settings while signed in.
        allowDifferentEmails: true,
      },
    },
    advanced: { database: { generateId: "uuid" } },
    telemetry: { enabled: false },
  });
  return Object.assign(auth, { requiresTwoFactorOf: createTwoFactorRepository(db).isRequiredOf });
}

export type Auth = ReturnType<typeof createAuth>;
