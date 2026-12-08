import { createRootRoute, Outlet } from "@tanstack/react-router";
import { NotFoundPage } from "../features/errors/components/NotFoundPage.js";

export const Route = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage,
});
