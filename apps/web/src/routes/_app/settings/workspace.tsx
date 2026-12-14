import { createFileRoute, redirect } from "@tanstack/react-router";
import { isAdmin } from "../../../features/auth/roles.js";
import { WorkspaceSettings } from "../../../features/workspace/components/WorkspaceSettings.js";

export const Route = createFileRoute("/_app/settings/workspace")({
  staticData: { title: "Workspace - Settings" },
  beforeLoad: ({ context }) => {
    if (!isAdmin(context.user)) {
      throw redirect({ to: "/settings/account", replace: true });
    }
  },
  component: WorkspaceTab,
});

function WorkspaceTab() {
  const { workspace } = Route.useRouteContext();
  return <WorkspaceSettings workspace={workspace} />;
}
