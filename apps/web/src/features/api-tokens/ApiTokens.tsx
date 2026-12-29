import type { ApiToken } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { Card } from "../../components/ui/Card.js";
import { ApiTokenRow } from "./ApiTokenRow.js";
import { ConnectDialog } from "./ConnectDialog.js";
import { NewApiTokenDialog } from "./NewApiTokenDialog.js";

export function ApiTokens({ tokens }: { tokens: ApiToken[] }) {
  const [adding, setAdding] = useState(false);
  const [secret, setSecret] = useState<string>();

  return (
    <section className="mx-6 max-w-2xl space-y-4 md:mx-10">
      <div>
        <h2 className="font-medium">AI assistants and scripts</h2>
        <p className="text-sm text-text-muted">
          With an API token your AI assistant (over MCP) or your own script works with the projects,
          tasks and notes you can see, as you. We email you when one is made.
        </p>
      </div>
      {tokens.length > 0 && (
        <Card className="p-0">
          <ul aria-label="API tokens" className="divide-y divide-border">
            {tokens.map((token) => (
              <ApiTokenRow key={token.id} token={token} />
            ))}
          </ul>
        </Card>
      )}
      <Button
        variant="secondary"
        onClick={() => {
          setAdding(true);
        }}
      >
        <Plus />
        New token
      </Button>
      {adding && (
        <NewApiTokenDialog
          onMade={setSecret}
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
      {secret && (
        <ConnectDialog
          secret={secret}
          onClose={() => {
            setSecret(undefined);
          }}
        />
      )}
    </section>
  );
}
