import type { Env } from "../../config/env.js";
import {
  EMAIL_CHANGE_TTL_SECONDS,
  RESET_TOKEN_TTL_SECONDS,
  type AuthEmails,
} from "../auth/auth.js";
import { TWO_FACTOR_CODE_MINUTES } from "../auth/two-factor.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import { emailBrand } from "./email-brand.js";
import type { Mailer } from "./mailer.js";
import { apiTokenCreatedEmail } from "./templates/api-token-created.js";
import { confirmNewEmail } from "./templates/confirm-new-email.js";
import { emailChangeRequested } from "./templates/email-change-requested.js";
import { newSignInEmail } from "./templates/new-sign-in.js";
import { passkeyAddedEmail, passkeyRemovedEmail } from "./templates/passkeys.js";
import { passwordChangedEmail } from "./templates/password-changed.js";
import { describeDevice } from "../sessions/device-label.js";
import { resetPasswordEmail } from "./templates/reset-password.js";
import { twoFactorCodeEmail } from "./templates/two-factor-code.js";
import { twoFactorDisabledEmail } from "./templates/two-factor-disabled.js";

function formatTime(date: Date, timeZone: string | null | undefined) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: timeZone ?? "UTC",
  }).format(date);
}

export function createAuthEmails(
  mailer: Mailer,
  workspace: WorkspaceService,
  env: Env,
): AuthEmails {
  const brand = () => emailBrand(workspace, env);

  return {
    sendResetPassword: async (user, token) => {
      const url = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
      await mailer.send(
        resetPasswordEmail({
          brand: await brand(),
          to: user.email,
          name: user.name,
          url,
          expiresInMinutes: RESET_TOKEN_TTL_SECONDS / 60,
        }),
      );
    },
    sendPasswordChanged: async (user) => {
      await mailer.send(
        passwordChangedEmail({ brand: await brand(), to: user.email, name: user.name }),
      );
    },
    sendConfirmNewEmail: async (user, url) => {
      await mailer.send(
        confirmNewEmail({
          brand: await brand(),
          to: user.email,
          name: user.name,
          url,
          expiresInMinutes: EMAIL_CHANGE_TTL_SECONDS / 60,
        }),
      );
    },
    sendEmailChangeRequested: async (user, newEmail) => {
      await mailer.send(
        emailChangeRequested({ brand: await brand(), to: user.email, name: user.name, newEmail }),
      );
    },
    sendTwoFactorCode: async (user, code) => {
      await mailer.send(
        twoFactorCodeEmail({
          brand: await brand(),
          to: user.email,
          name: user.name,
          code,
          expiresInMinutes: TWO_FACTOR_CODE_MINUTES,
        }),
      );
    },
    sendTwoFactorDisabled: async (user) => {
      await mailer.send(
        twoFactorDisabledEmail({ brand: await brand(), to: user.email, name: user.name }),
      );
    },
    sendPasskeyAdded: async (user) => {
      await mailer.send(
        passkeyAddedEmail({ brand: await brand(), to: user.email, name: user.name }),
      );
    },
    sendPasskeyRemoved: async (user) => {
      await mailer.send(
        passkeyRemovedEmail({ brand: await brand(), to: user.email, name: user.name }),
      );
    },
    sendApiTokenCreated: async (user, tokenName) => {
      await mailer.send(
        apiTokenCreatedEmail({ brand: await brand(), to: user.email, name: user.name, tokenName }),
      );
    },
    sendNewSignIn: async (user, session) => {
      await mailer.send(
        newSignInEmail({
          brand: await brand(),
          to: user.email,
          name: user.name,
          device: describeDevice(session.userAgent).label,
          ipAddress: session.ipAddress ?? null,
          when: formatTime(session.createdAt, user.timezone),
        }),
      );
    },
  };
}
