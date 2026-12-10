import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { isSetupRequired } from "../features/setup/setup.api.js";
import { AppShell } from "../features/shell/components/AppShell.js";

export const Route = createFileRoute("/_app")({
  beforeLoad: async () => {
    if (await isSetupRequired()) {
      throw redirect({ to: "/setup" });
    }
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
