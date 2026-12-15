import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { EmailSettings } from "../../../features/account/components/EmailSettings.js";
import { PasswordSettings } from "../../../features/account/components/PasswordSettings.js";
import { SessionsSettings } from "../../../features/account/components/SessionsSettings.js";
import { listSessions } from "../../../features/account/sessions.api.js";
import { ProfileSettings } from "../../../features/account/components/ProfileSettings.js";
import { TwoFactorSettings } from "../../../features/account/components/TwoFactorSettings.js";
import { getTwoFactorStatus } from "../../../features/account/two-factor.api.js";
import { getAuthConfig } from "../../../features/auth/auth-config.api.js";
import { ConnectedAccounts } from "../../../features/auth/components/ConnectedAccounts.js";
import { listLinkedAccounts } from "../../../features/auth/github.api.js";

export const Route = createFileRoute("/_app/settings/account")({
  staticData: { title: "Account - Settings" },
  validateSearch: z.object({
    error: z.string().optional(),
    emailChange: z.literal("done").optional(),
  }),
  loader: async () => {
    const [authConfig, accounts, twoFactor, sessions] = await Promise.all([
      getAuthConfig(),
      listLinkedAccounts(),
      getTwoFactorStatus(),
      listSessions(),
    ]);
    return { github: authConfig.github, accounts, twoFactor, sessions };
  },
  component: AccountSettings,
});

// The email confirmation link and GitHub both report problems through `error`.
function splitErrors(search: { error?: string; emailChange?: "done" }) {
  if (!search.emailChange) {
    return { githubError: search.error, confirmation: undefined };
  }
  if (search.error) {
    return { githubError: undefined, confirmation: "failed" as const };
  }
  return { githubError: undefined, confirmation: "done" as const };
}

function AccountSettings() {
  const { user, workspace } = Route.useRouteContext();
  const { github, accounts, twoFactor, sessions } = Route.useLoaderData();
  const { githubError, confirmation } = splitErrors(Route.useSearch());
  const hasPassword = accounts.some((account) => account.providerId === "credential");

  return (
    <div className="space-y-10">
      <ProfileSettings user={user} />
      <EmailSettings email={user.email} hasPassword={hasPassword} confirmation={confirmation} />
      <PasswordSettings hasPassword={hasPassword} />
      <TwoFactorSettings
        enabled={user.twoFactorEnabled}
        authenticator={twoFactor.authenticator}
        hasPassword={hasPassword}
        workspaceName={workspace.name}
      />
      <SessionsSettings sessions={sessions} />
      {github && <ConnectedAccounts accounts={accounts} error={githubError} />}
    </div>
  );
}
