import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { getAuthConfig } from "../../features/auth/auth-config.api.js";
import { ConnectedAccounts } from "../../features/auth/components/ConnectedAccounts.js";
import { listLinkedAccounts } from "../../features/auth/github.api.js";
import { WorkspaceSettings } from "../../features/workspace/components/WorkspaceSettings.js";

export const Route = createFileRoute("/_app/settings")({
  staticData: { title: "Settings" },
  validateSearch: z.object({ error: z.string().optional() }),
  loader: async () => {
    const authConfig = await getAuthConfig();
    if (!authConfig.github) {
      return { accounts: undefined };
    }
    return { accounts: await listLinkedAccounts() };
  },
  component: SettingsPage,
});

function SettingsPage() {
  const { user, workspace } = Route.useRouteContext();
  const { accounts } = Route.useLoaderData();
  const { error } = Route.useSearch();
  const isAdmin = user.role === "owner" || user.role === "admin";

  if (!accounts && !isAdmin) {
    return (
      <>
        <PageHeader title="Settings" />
        <EmptyState
          icon={<Settings />}
          title="Coming soon"
          description="Profile and notification settings."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-10">
        {accounts && <ConnectedAccounts accounts={accounts} error={error} />}
        {isAdmin && <WorkspaceSettings workspace={workspace} />}
      </div>
    </>
  );
}
