import type { CodeAccount } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Card } from "../../components/ui/Card.js";
import { disconnectCodeAccount } from "../../components/ui/code/code-accounts.api.js";
import { showProblem } from "../../components/ui/toasts.js";
import { reasonOf } from "../../lib/api.js";

interface CodeAccountsProps {
  accounts: CodeAccount[];
  // Coming back from GitHub without an account.
  failed: boolean;
}

export function CodeAccounts({ accounts, failed }: CodeAccountsProps) {
  const router = useRouter();

  async function disconnect(id: string) {
    try {
      await disconnectCodeAccount(id);
      await router.invalidate();
    } catch (error) {
      showProblem(reasonOf(error));
    }
  }

  if (accounts.length === 0 && !failed) {
    return null;
  }
  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Accounts for code</h2>
        <p className="text-sm text-text-muted">
          To review, merge and create branches under your own name.
        </p>
      </div>
      {failed && <Alert>Your GitHub account isn&apos;t connected. Go back and try it again.</Alert>}
      {accounts.length > 0 && (
        <Card className="p-0">
          <ul aria-label="Accounts for code" className="divide-y divide-border">
            {accounts.map(({ id, name, host }) => (
              <li key={id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{name}</p>
                  <p className="truncate text-text-muted">{new URL(host).host}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Disconnect ${name}`}
                  onClick={() => void disconnect(id)}
                >
                  Disconnect
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
