import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ResetPasswordPage } from "../features/auth/components/ResetPasswordPage.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";

export const Route = createFileRoute("/reset-password")({
  staticData: { title: "Reset password" },
  validateSearch: z.object({ token: z.string().optional() }),
  beforeLoad: redirectToSetupIfNeeded,
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  const { token } = Route.useSearch();
  const { workspace } = Route.useRouteContext();
  return <ResetPasswordPage workspace={workspace} token={token} />;
}
