import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { EmailSettings } from "../../../features/account/components/EmailSettings.js";
import { PasswordSettings } from "../../../features/account/components/PasswordSettings.js";
import { ProfileSettings } from "../../../features/account/components/ProfileSettings.js";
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
    const [authConfig, accounts] = await Promise.all([getAuthConfig(), listLinkedAccounts()]);
    return { github: authConfig.github, accounts };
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
  const { user } = Route.useRouteContext();
  const { github, accounts } = Route.useLoaderData();
  const { githubError, confirmation } = splitErrors(Route.useSearch());
  const hasPassword = accounts.some((account) => account.providerId === "credential");

  return (
    <div className="space-y-10">
      <ProfileSettings user={user} />
      <EmailSettings email={user.email} hasPassword={hasPassword} confirmation={confirmation} />
      <PasswordSettings hasPassword={hasPassword} />
      {github && <ConnectedAccounts accounts={accounts} error={githubError} />}
    </div>
  );
}
