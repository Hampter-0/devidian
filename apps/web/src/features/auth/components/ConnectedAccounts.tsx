import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { GitHubIcon } from "../../../components/ui/GitHubIcon.js";
import { linkGitHub, unlinkAccount, type LinkedAccount } from "../github.api.js";
import { gitHubErrorMessage } from "../github-errors.js";

interface ConnectedAccountsProps {
  accounts: LinkedAccount[];
  error?: string;
}

function GitHubAction({
  accounts,
  onError,
}: {
  accounts: LinkedAccount[];
  onError: (message: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const github = accounts.find((account) => account.providerId === "github");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      await router.invalidate();
    } catch {
      onError("Could not update the GitHub connection. Try again.");
    }
    setBusy(false);
  }

  if (!github) {
    return (
      <Button variant="secondary" disabled={busy} onClick={() => void run(linkGitHub)}>
        Connect
      </Button>
    );
  }
  if (accounts.length === 1) {
    return <span className="text-sm text-text-muted">Only sign-in method</span>;
  }
  return (
    <Button
      variant="ghost"
      disabled={busy}
      onClick={() => void run(() => unlinkAccount(github.id))}
    >
      Disconnect
    </Button>
  );
}

export function ConnectedAccounts({ accounts, error }: ConnectedAccountsProps) {
  const [actionError, setActionError] = useState<string>();
  const connected = accounts.some((account) => account.providerId === "github");
  const message = actionError ?? gitHubErrorMessage(error);
  let status = "Not connected";
  if (connected) {
    status = "Connected. You can sign in with GitHub.";
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Connected accounts</h2>
        <p className="text-sm text-text-muted">Sign in with GitHub instead of your password.</p>
      </div>
      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <GitHubIcon className="size-6 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">GitHub</p>
            <p className="text-sm text-text-muted">{status}</p>
          </div>
          <GitHubAction accounts={accounts} onError={setActionError} />
        </div>
        {message && <Alert>{message}</Alert>}
      </Card>
    </section>
  );
}
