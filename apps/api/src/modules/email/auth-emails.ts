import type { Env } from "../../config/env.js";
import { RESET_TOKEN_TTL_SECONDS, type AuthEmails } from "../auth/auth.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import type { Mailer } from "./mailer.js";
import type { EmailBrand } from "./templates/layout.js";
import { passwordChangedEmail } from "./templates/password-changed.js";
import { resetPasswordEmail } from "./templates/reset-password.js";

export function createAuthEmails(
  mailer: Mailer,
  workspace: WorkspaceService,
  env: Env,
): AuthEmails {
  async function brand(): Promise<EmailBrand> {
    const { name, logoUrl } = await workspace.get();
    const appUrl = env.APP_URL;
    if (!logoUrl) {
      return { name, appUrl, logoUrl: `${appUrl}/email-logo.png` };
    }
    // Mail clients can't show SVG, so an SVG logo falls back to the workspace name.
    if (logoUrl.endsWith(".svg")) {
      return { name, appUrl };
    }
    return { name, appUrl, logoUrl: `${appUrl}${logoUrl}` };
  }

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
  };
}
