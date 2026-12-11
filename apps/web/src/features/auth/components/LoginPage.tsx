import type { Workspace } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../../components/ui/Alert.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { gitHubErrorMessage } from "../github-errors.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { GitHubButton } from "./GitHubButton.js";
import { LoginForm } from "./LoginForm.js";

interface LoginPageProps {
  workspace: Workspace;
  github: boolean;
  redirectTo?: string;
  error?: string;
}

function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-xs text-text-muted">
      <div className="h-px flex-1 bg-border" />
      or
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

export function LoginPage({ workspace, github, redirectTo, error }: LoginPageProps) {
  const router = useRouter();
  const target = safeRedirectTarget(redirectTo);
  const githubError = gitHubErrorMessage(error);

  function goBack() {
    router.history.push(target);
  }

  return (
    <CenteredPage
      title={`Sign in to ${workspace.name}`}
      description="Welcome back. Sign in to continue."
      logoUrl={workspace.logoUrl}
    >
      <div className="space-y-5">
        {githubError && <Alert>{githubError}</Alert>}
        {github && (
          <>
            <GitHubButton returnTo={target} />
            <OrDivider />
          </>
        )}
        <LoginForm onSignedIn={goBack} />
      </div>
    </CenteredPage>
  );
}
