import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "../features/auth/components/ForgotPasswordPage.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";

export const Route = createFileRoute("/forgot-password")({
  staticData: { title: "Reset password" },
  beforeLoad: redirectToSetupIfNeeded,
  component: ForgotPasswordRoute,
});

function ForgotPasswordRoute() {
  const { workspace } = Route.useRouteContext();
  return <ForgotPasswordPage workspace={workspace} />;
}
