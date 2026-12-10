import type { Workspace } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { LoginForm } from "./LoginForm.js";

interface LoginPageProps {
  workspace: Workspace;
  redirectTo?: string;
}

export function LoginPage({ workspace, redirectTo }: LoginPageProps) {
  const router = useRouter();

  function goBack() {
    router.history.push(safeRedirectTarget(redirectTo));
  }

  return (
    <CenteredPage
      title={`Sign in to ${workspace.name}`}
      description="Welcome back. Sign in to continue."
      logoUrl={workspace.logoUrl}
    >
      <LoginForm onSignedIn={goBack} />
    </CenteredPage>
  );
}
