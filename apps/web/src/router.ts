import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen.js";

export function createAppRouter(history?: RouterHistory) {
  return createRouter({ routeTree, history, defaultPreload: "intent" });
}

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    title?: string;
  }

  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
