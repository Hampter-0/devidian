import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSessionUser } from "../features/auth/session.api.js";
import { UserMenu } from "../features/auth/components/UserMenu.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";
import { AppShell } from "../features/shell/components/AppShell.js";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ location }) => {
    await redirectToSetupIfNeeded();
    const user = await getSessionUser();
    if (!user) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
    if (user.mustChangePassword) {
      throw redirect({ to: "/choose-password" });
    }
    return { user };
  },
  component: AppLayout,
});

function AppLayout() {
  const { user, workspace } = Route.useRouteContext();

  return (
    <AppShell
      workspace={workspace}
      userMenu={(collapsed) => <UserMenu user={user} collapsed={collapsed} />}
    >
      <Outlet />
    </AppShell>
  );
}
