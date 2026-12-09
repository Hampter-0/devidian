import { createRootRoute, Outlet } from "@tanstack/react-router";
import { TooltipProvider } from "../components/ui/TooltipProvider.js";
import { NotFoundPage } from "../features/errors/components/NotFoundPage.js";

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

function RootLayout() {
  return (
    <TooltipProvider>
      <Outlet />
    </TooltipProvider>
  );
}
