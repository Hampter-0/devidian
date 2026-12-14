import type { Workspace } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../../components/ui/Alert.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { OrDivider } from "../../../components/ui/OrDivider.js";
import { gitHubErrorMessage } from "../github-errors.js";
import { signInWithGitHub } from "../github.api.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { GitHubButton } from "../../../components/ui/GitHubButton.js";
import { LoginForm } from "./LoginForm.js";

interface LoginPageProps {
  workspace: Workspace;
  github: boolean;
  redirectTo?: string;
  error?: string;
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
            <GitHubButton start={() => signInWithGitHub(target)} />
            <OrDivider />
          </>
        )}
        <LoginForm onSignedIn={goBack} />
      </div>
    </CenteredPage>
  );
}
