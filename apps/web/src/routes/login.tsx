import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { LoginPage } from "../features/auth/components/LoginPage.js";
import { getSessionUser } from "../features/auth/session.api.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";

export const Route = createFileRoute("/login")({
  staticData: { title: "Sign in" },
  validateSearch: z.object({ redirect: z.string().optional() }),
  beforeLoad: async () => {
    await redirectToSetupIfNeeded();
    if (await getSessionUser()) {
      throw redirect({ to: "/" });
    }
  },
  component: LoginRoute,
});

function LoginRoute() {
  const { redirect: target } = Route.useSearch();
  const { workspace } = Route.useRouteContext();
  return <LoginPage redirectTo={target} workspace={workspace} />;
}
