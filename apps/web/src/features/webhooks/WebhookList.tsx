import type { Webhook } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { Card } from "../../components/ui/Card.js";
import { SecretDialog } from "./SecretDialog.js";
import { WebhookDialog } from "./WebhookDialog.js";
import { WebhookRow } from "./WebhookRow.js";

interface WebhookListProps {
  webhooks: Webhook[];
  // Null for those of the workspace.
  projectKey: string | null;
}

export function WebhookList({ webhooks, projectKey }: WebhookListProps) {
  const [adding, setAdding] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      {webhooks.length > 0 && (
        <Card className="p-0">
          <ul aria-label="Webhooks" className="divide-y divide-border">
            {webhooks.map((webhook) => (
              <WebhookRow key={webhook.id} webhook={webhook} onSecret={setSecret} />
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
        New webhook
      </Button>
      {adding && (
        <WebhookDialog
          projectKey={projectKey}
          onSecret={setSecret}
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
      {secret && (
        <SecretDialog
          secret={secret}
          onClose={() => {
            setSecret(null);
          }}
        />
      )}
    </div>
  );
}
