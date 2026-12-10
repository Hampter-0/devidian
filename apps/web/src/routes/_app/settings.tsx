import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { WorkspaceSettings } from "../../features/workspace/components/WorkspaceSettings.js";

export const Route = createFileRoute("/_app/settings")({
  staticData: { title: "Settings" },
  component: SettingsPage,
});

function SettingsPage() {
  const { user, workspace } = Route.useRouteContext();

  if (user.role !== "owner" && user.role !== "admin") {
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
      <WorkspaceSettings workspace={workspace} />
    </>
  );
}
