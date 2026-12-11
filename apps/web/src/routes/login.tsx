import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { getAuthConfig } from "../features/auth/auth-config.api.js";
import { LoginPage } from "../features/auth/components/LoginPage.js";
import { getSessionUser } from "../features/auth/session.api.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";

export const Route = createFileRoute("/login")({
  staticData: { title: "Sign in" },
  validateSearch: z.object({ redirect: z.string().optional(), error: z.string().optional() }),
  beforeLoad: async () => {
    await redirectToSetupIfNeeded();
    if (await getSessionUser()) {
      throw redirect({ to: "/" });
    }
    return { authConfig: await getAuthConfig() };
  },
  component: LoginRoute,
});

function LoginRoute() {
  const { redirect: target, error } = Route.useSearch();
  const { workspace, authConfig } = Route.useRouteContext();
  return (
    <LoginPage workspace={workspace} github={authConfig.github} redirectTo={target} error={error} />
  );
}
