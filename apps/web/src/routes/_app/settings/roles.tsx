import { createFileRoute } from "@tanstack/react-router";
import { isAdmin } from "../../../features/auth/roles.js";
import { listRoles } from "../../../features/projects/roles/roles.api.js";
import { RolesSettings } from "../../../features/projects/roles/RolesSettings.js";

export const Route = createFileRoute("/_app/settings/roles")({
  staticData: { title: "Roles - Settings" },
  loader: () => listRoles(),
  component: RolesTab,
});

function RolesTab() {
  const { user } = Route.useRouteContext();
  return <RolesSettings roles={Route.useLoaderData()} canManage={isAdmin(user)} />;
}
