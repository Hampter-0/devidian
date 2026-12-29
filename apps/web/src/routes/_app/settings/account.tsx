import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { EmailSettings } from "../../../features/account/components/EmailSettings.js";
import { PasswordSettings } from "../../../features/account/components/PasswordSettings.js";
import { SessionsSettings } from "../../../features/account/components/SessionsSettings.js";
import { listSessions } from "../../../features/account/sessions.api.js";
import { PasskeysSettings } from "../../../features/account/components/PasskeysSettings.js";
import { listPasskeys } from "../../../features/account/passkeys.api.js";
import { ProfileSettings } from "../../../features/account/components/ProfileSettings.js";
import { TwoFactorSettings } from "../../../features/account/components/TwoFactorSettings.js";
import { getTwoFactorStatus } from "../../../features/account/two-factor.api.js";
import { getServerConfig } from "../../../lib/server-config.api.js";
import { CodeAccounts } from "../../../features/code/CodeAccounts.js";
import { listCodeAccounts } from "../../../components/ui/code/code-accounts.api.js";
import { ConnectedAccounts } from "../../../features/auth/components/ConnectedAccounts.js";
import { listLinkedAccounts } from "../../../features/auth/github.api.js";

export const Route = createFileRoute("/_app/settings/account")({
  staticData: { title: "Account - Settings" },
  validateSearch: z.object({
    error: z.string().optional(),
    emailChange: z.literal("done").optional(),
    github: z.literal("failed").optional().catch(undefined),
  }),
  loader: async () => {
    const [authConfig, accounts, twoFactor, sessions, codeAccounts, passkeys] = await Promise.all([
      getServerConfig(),
      listLinkedAccounts(),
      getTwoFactorStatus(),
      listSessions(),
      listCodeAccounts(),
      listPasskeys(),
    ]);
    return { github: authConfig.github, accounts, twoFactor, sessions, codeAccounts, passkeys };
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
  const { github, accounts, twoFactor, sessions, codeAccounts, passkeys } = Route.useLoaderData();
  const search = Route.useSearch();
  const { githubError, confirmation } = splitErrors(search);
  const hasPassword = accounts.some((account) => account.providerId === "credential");

  return (
    <div className="space-y-10">
      <ProfileSettings user={user} />
      <EmailSettings email={user.email} hasPassword={hasPassword} confirmation={confirmation} />
      <PasswordSettings hasPassword={hasPassword} />
      <PasskeysSettings passkeys={passkeys} />
      <TwoFactorSettings
        enabled={user.twoFactorEnabled}
        authenticator={twoFactor.authenticator}
        hasPassword={hasPassword}
        workspaceName={workspace.name}
      />
      <SessionsSettings sessions={sessions} />
      <CodeAccounts accounts={codeAccounts} failed={search.github === "failed"} />
      {github && <ConnectedAccounts accounts={accounts} error={githubError} />}
    </div>
  );
}
