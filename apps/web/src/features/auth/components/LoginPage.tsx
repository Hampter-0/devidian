import { useRouter } from "@tanstack/react-router";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { LoginForm } from "./LoginForm.js";

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();

  function goBack() {
    router.history.push(safeRedirectTarget(redirectTo));
  }

  return (
    <CenteredPage title="Sign in to Devidian" description="Welcome back. Sign in to continue.">
      <LoginForm onSignedIn={goBack} />
    </CenteredPage>
  );
}
