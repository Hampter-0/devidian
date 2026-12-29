import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { getRegistration } from "../lib/registration.api.js";
import { getServerConfig } from "../lib/server-config.api.js";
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
    const [authConfig, registration] = await Promise.all([getServerConfig(), getRegistration()]);
    return { authConfig, registration };
  },
  component: LoginRoute,
});

function LoginRoute() {
  const { redirect: target, error } = Route.useSearch();
  const { workspace, authConfig, registration } = Route.useRouteContext();
  return (
    <LoginPage
      workspace={workspace}
      github={authConfig.github}
      registers={registration.open}
      redirectTo={target}
      error={error}
    />
  );
}
