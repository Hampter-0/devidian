import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PageHeader } from "../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../components/ui/TabLinks.js";
import { isAdmin } from "../../features/auth/roles.js";

export const Route = createFileRoute("/_app/settings")({
  staticData: { title: "Settings" },
  component: SettingsLayout,
});

function SettingsLayout() {
  const { user } = Route.useRouteContext();
  const tabs: TabLink[] = [
    { to: "/settings/account", label: "Account" },
    { to: "/settings/notifications", label: "Notifications" },
  ];
  if (isAdmin(user)) {
    tabs.push({ to: "/settings/workspace", label: "Workspace" });
  }
  if (user.role !== "guest") {
    tabs.push({ to: "/settings/integrations", label: "Integrations" });
  }
  tabs.push({ to: "/settings/members", label: "Members" });
  tabs.push({ to: "/settings/teams", label: "Teams" });
  if (user.role !== "guest") {
    tabs.push({ to: "/settings/roles", label: "Roles" });
    tabs.push({ to: "/settings/templates", label: "Templates" });
  }
  if (isAdmin(user)) {
    tabs.push({ to: "/settings/updates", label: "Updates" });
  }

  return (
    <>
      <PageHeader title="Settings" />
      <TabLinks label="Settings" tabs={tabs} />
      <div className="py-8">
        <Outlet />
      </div>
    </>
  );
}
