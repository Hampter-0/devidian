import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ProfileSettings } from "../../../features/account/components/ProfileSettings.js";
import { getAuthConfig } from "../../../features/auth/auth-config.api.js";
import { ConnectedAccounts } from "../../../features/auth/components/ConnectedAccounts.js";
import { listLinkedAccounts } from "../../../features/auth/github.api.js";

export const Route = createFileRoute("/_app/settings/account")({
  staticData: { title: "Account - Settings" },
  validateSearch: z.object({ error: z.string().optional() }),
  loader: async () => {
    const authConfig = await getAuthConfig();
    if (!authConfig.github) {
      return { accounts: undefined };
    }
    return { accounts: await listLinkedAccounts() };
  },
  component: AccountSettings,
});

function AccountSettings() {
  const { user } = Route.useRouteContext();
  const { accounts } = Route.useLoaderData();
  const { error } = Route.useSearch();

  return (
    <div className="space-y-10">
      <ProfileSettings user={user} />
      {accounts && <ConnectedAccounts accounts={accounts} error={error} />}
    </div>
  );
}
