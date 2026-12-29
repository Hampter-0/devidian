import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { RegisterPage } from "../features/auth/components/RegisterPage.js";
import { getSessionUser } from "../features/auth/session.api.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";
import { getRegistration } from "../lib/registration.api.js";
import { getServerConfig } from "../lib/server-config.api.js";

export const Route = createFileRoute("/register")({
  staticData: { title: "Create an account" },
  validateSearch: z.object({ error: z.string().optional() }),
  beforeLoad: async () => {
    await redirectToSetupIfNeeded();
    if (await getSessionUser()) {
      throw redirect({ to: "/" });
    }
    const [authConfig, registration] = await Promise.all([getServerConfig(), getRegistration()]);
    if (!registration.open) {
      throw redirect({ to: "/login" });
    }
    return { authConfig, registration };
  },
  component: RegisterRoute,
});

function RegisterRoute() {
  const { workspace, authConfig, registration } = Route.useRouteContext();
  const { error } = Route.useSearch();
  return (
    <RegisterPage
      workspace={workspace}
      registration={registration}
      github={authConfig.github}
      error={error}
    />
  );
}
