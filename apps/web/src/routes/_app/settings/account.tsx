import { createFileRoute } from "@tanstack/react-router";
import { UserRound } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "../../../components/ui/EmptyState.js";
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
  const { accounts } = Route.useLoaderData();
  const { error } = Route.useSearch();

  if (!accounts) {
    return (
      <EmptyState
        icon={<UserRound />}
        title="Coming soon"
        description="Your profile, password and notification settings."
      />
    );
  }
  return <ConnectedAccounts accounts={accounts} error={error} />;
}
