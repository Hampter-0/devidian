import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { CenteredPage } from "../components/ui/CenteredPage.js";
import { ChoosePasswordForm } from "../features/auth/components/ChoosePasswordForm.js";
import { getSessionUser } from "../features/auth/session.api.js";

export const Route = createFileRoute("/choose-password")({
  staticData: { title: "Choose a password" },
  beforeLoad: async () => {
    const user = await getSessionUser();
    if (!user) {
      throw redirect({ to: "/login" });
    }
    if (!user.mustChangePassword) {
      throw redirect({ to: "/" });
    }
  },
  component: ChoosePasswordRoute,
});

function ChoosePasswordRoute() {
  const router = useRouter();
  const { workspace } = Route.useRouteContext();

  return (
    <CenteredPage
      title="Choose your password"
      description="You signed in with a temporary password. Pick your own to continue."
      logoUrl={workspace.logoUrl}
    >
      <ChoosePasswordForm
        onDone={() => {
          void router.navigate({ to: "/" });
        }}
      />
    </CenteredPage>
  );
}
