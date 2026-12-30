import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { z } from "zod";
import { Button } from "../components/ui/Button.js";
import { CenteredPage } from "../components/ui/CenteredPage.js";
import { TwoFactorChoices } from "../features/account/components/TwoFactorChoices.js";
import { safeRedirectTarget } from "../features/auth/redirect-target.js";
import { getSessionUser, needsTwoFactor, signOut } from "../features/auth/session.api.js";
import { getTwoFactorStatus } from "../lib/two-factor.api.js";

export const Route = createFileRoute("/set-up-two-factor")({
  staticData: { title: "Set up two-step verification" },
  validateSearch: z.object({ redirect: z.string().optional() }),
  beforeLoad: async ({ search }) => {
    const user = await getSessionUser();
    if (!user) {
      throw redirect({ to: "/login" });
    }
    if (!(await needsTwoFactor(user))) {
      throw redirect({ href: safeRedirectTarget(search.redirect) });
    }
  },
  loader: () => getTwoFactorStatus(),
  component: SetUpTwoFactorRoute,
});

function SetUpTwoFactorRoute() {
  const router = useRouter();
  const { workspace } = Route.useRouteContext();
  const { emailCodes } = Route.useLoaderData();

  async function leave() {
    await signOut();
    await router.navigate({ to: "/login" });
  }

  return (
    <CenteredPage
      title="Set up two-step verification"
      description={`${workspace.name} asks everyone for a code after their password.`}
      logoUrl={workspace.logoUrl}
    >
      <div className="space-y-5">
        <p className="text-sm text-text-muted">
          An authenticator app on your phone is safest, and also works without internet.
        </p>
        <TwoFactorChoices emailCodes={emailCodes} workspaceName={workspace.name} />
        <Button variant="ghost" onClick={() => void leave()}>
          Sign out
        </Button>
      </div>
    </CenteredPage>
  );
}
