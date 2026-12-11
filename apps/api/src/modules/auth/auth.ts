import { APP_NAME, PASSWORD_MIN_LENGTH } from "@devidian/shared";
import { account, session, user, verification, type Database } from "@devidian/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Env } from "../../config/env.js";

const VITE_DEV_ORIGIN = "http://localhost:5173";

function trustedOrigins(env: Env) {
  if (env.NODE_ENV === "development") {
    return [env.APP_URL, VITE_DEV_ORIGIN];
  }
  return [env.APP_URL];
}

export const RESET_TOKEN_TTL_SECONDS = 60 * 60;

export interface AuthEmails {
  sendResetPassword: (user: AuthEmailUser, token: string) => Promise<void>;
  sendPasswordChanged: (user: AuthEmailUser) => Promise<void>;
}

export interface AuthEmailUser {
  name: string;
  email: string;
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

export function createAuth(db: Database, env: Env, emails: AuthEmails) {
  return betterAuth({
    appName: APP_NAME,
    baseURL: env.APP_URL,
    basePath: "/api/auth",
    secret: env.AUTH_SECRET,
    trustedOrigins: trustedOrigins(env),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    user: {
      additionalFields: { role: { type: "string", input: false, defaultValue: "member" } },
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
}

export type Auth = ReturnType<typeof createAuth>;
