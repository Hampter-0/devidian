import { createFileRoute, redirect } from "@tanstack/react-router";
import { isAdmin } from "../../../features/auth/roles.js";
import { getBackups } from "../../../features/workspace/backups.api.js";
import { BackupsCard } from "../../../features/workspace/components/BackupsCard.js";
import { WorkspaceSettings } from "../../../features/workspace/components/WorkspaceSettings.js";

export const Route = createFileRoute("/_app/settings/workspace")({
  staticData: { title: "Workspace - Settings" },
  beforeLoad: ({ context }) => {
    if (!isAdmin(context.user)) {
      throw redirect({ to: "/settings/account", replace: true });
    }
  },
  loader: () => getBackups(),
  component: WorkspaceTab,
});

function WorkspaceTab() {
  const { workspace } = Route.useRouteContext();
  return (
    <div className="space-y-10">
      <WorkspaceSettings workspace={workspace} />
      <BackupsCard initial={Route.useLoaderData()} />
    </div>
  );
}
