import { useRouter } from "@tanstack/react-router";
import { Button } from "../../../components/ui/Button.js";
import { signOut } from "../../auth/session.api.js";

// The server only takes a passkey from someone who signed in within the last day.
export function SignInAgain() {
  const router = useRouter();

  async function start() {
    await signOut();
    await router.navigate({ to: "/login", search: { redirect: "/settings/account" } });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        It has been a while since you signed in. Sign in again to show it&apos;s you.
      </p>
      <Button className="w-full" onClick={() => void start()}>
        Sign in again
      </Button>
    </div>
  );
}
