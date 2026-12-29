import { createRootRoute, Outlet } from "@tanstack/react-router";
import { Toaster } from "../components/ui/Toaster.js";
import { TooltipProvider } from "../components/ui/TooltipProvider.js";
import { NotFoundPage } from "../features/errors/components/NotFoundPage.js";
import { getWorkspace } from "../features/workspace/workspace.api.js";
import { useBranding } from "../lib/use-branding.js";
import { useDocumentTitle } from "../lib/useDocumentTitle.js";

export const Route = createRootRoute({
  beforeLoad: async () => ({ workspace: await getWorkspace() }),
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

function RootLayout() {
  const { workspace } = Route.useRouteContext();
  useDocumentTitle(workspace.name);
  useBranding(workspace);

  return (
    <TooltipProvider>
      <Outlet />
      <Toaster />
    </TooltipProvider>
  );
}
