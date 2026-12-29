import type { Workspace } from "@devidian/shared";
import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { OrDivider } from "../../../components/ui/OrDivider.js";
import { gitHubErrorMessage } from "../github-errors.js";
import { signInWithGitHub } from "../github.api.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { GitHubButton } from "../../../components/ui/GitHubButton.js";
import { sendEmailCode } from "../two-factor.api.js";
import { LoginForm } from "./LoginForm.js";
import { PasskeyButton } from "./PasskeyButton.js";
import { OtherServer } from "./OtherServer.js";
import { TwoFactorForm } from "./TwoFactorForm.js";

interface LoginPageProps {
  workspace: Workspace;
  github: boolean;
  // Whether people can make an account themselves.
  registers: boolean;
  redirectTo?: string;
  error?: string;
}

export function LoginPage({ workspace, github, registers, redirectTo, error }: LoginPageProps) {
  const router = useRouter();
  const target = safeRedirectTarget(redirectTo);
  const githubError = gitHubErrorMessage(error);

  const [twoFactorMethods, setTwoFactorMethods] = useState<("totp" | "otp")[]>();

  function goBack() {
    router.history.push(target);
  }

  async function startTwoFactor(methods: ("totp" | "otp")[]) {
    if (!methods.includes("totp")) {
      await sendEmailCode();
    }
    setTwoFactorMethods(methods);
  }

  if (twoFactorMethods) {
    return (
      <CenteredPage
        title="Two-step verification"
        description="Enter a code to finish signing in."
        logoUrl={workspace.logoUrl}
      >
        <TwoFactorForm
          methods={twoFactorMethods}
          onSignedIn={goBack}
          onRestart={() => {
            setTwoFactorMethods(undefined);
          }}
        />
      </CenteredPage>
    );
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
        <LoginForm onSignedIn={goBack} onTwoFactor={startTwoFactor} />
        <PasskeyButton onSignedIn={goBack} />
        {registers && (
          <p className="text-center text-sm text-text-muted">
            No account yet?{" "}
            <Link to="/register" className="text-obsidian-300 hover:text-obsidian-100">
              Create one
            </Link>
          </p>
        )}
        <OtherServer />
      </div>
    </CenteredPage>
  );
}
