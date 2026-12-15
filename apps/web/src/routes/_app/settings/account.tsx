import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { PasswordSettings } from "../../../features/account/components/PasswordSettings.js";
import { ProfileSettings } from "../../../features/account/components/ProfileSettings.js";
import { getAuthConfig } from "../../../features/auth/auth-config.api.js";
import { ConnectedAccounts } from "../../../features/auth/components/ConnectedAccounts.js";
import { listLinkedAccounts } from "../../../features/auth/github.api.js";

export const Route = createFileRoute("/_app/settings/account")({
  staticData: { title: "Account - Settings" },
  validateSearch: z.object({ error: z.string().optional() }),
  loader: async () => {
    const [authConfig, accounts] = await Promise.all([getAuthConfig(), listLinkedAccounts()]);
    return { github: authConfig.github, accounts };
  },
  component: AccountSettings,
});

function AccountSettings() {
  const { user } = Route.useRouteContext();
  const { github, accounts } = Route.useLoaderData();
  const { error } = Route.useSearch();
  const hasPassword = accounts.some((account) => account.providerId === "credential");

  return (
    <div className="space-y-10">
      <ProfileSettings user={user} />
      <PasswordSettings hasPassword={hasPassword} />
      {github && <ConnectedAccounts accounts={accounts} error={error} />}
    </div>
  );
}
