import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { ErrorPage } from "./features/errors/components/ErrorPage.js";
import { routeTree } from "./routeTree.gen.js";

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    defaultPreload: "intent",
    defaultErrorComponent: ErrorPage,
  });
}

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    title?: string;
  }

  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
