import type { Webhook, WebhookDelivery } from "@devidian/shared";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { DeliveryRow } from "./DeliveryRow.js";
import { listDeliveries } from "./webhooks.api.js";

const LOOK_AGAIN = 3000;

export function DeliveriesDialog({ webhook, onClose }: { webhook: Webhook; onClose: () => void }) {
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      listDeliveries(webhook.id).then(
        (found) => {
          setDeliveries(found);
          setFailed(false);
        },
        () => {
          setFailed(true);
        },
      ),
    [webhook.id],
  );

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), LOOK_AGAIN);
    return () => {
      clearInterval(timer);
    };
  }, [load]);

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Log of ${webhook.name}`}
      description="What was sent in the last 30 days, at most the newest 50."
    >
      {failed && <Alert>Could not load the log.</Alert>}
      {deliveries?.length === 0 && <p className="text-sm text-text-muted">Nothing was sent yet.</p>}
      {deliveries && deliveries.length > 0 && (
        <ul
          aria-label="Deliveries"
          className="divide-y divide-border overflow-y-auto rounded-lg border border-border"
        >
          {deliveries.map((delivery) => (
            <DeliveryRow
              key={delivery.id}
              delivery={delivery}
              canSend={webhook.active}
              onSent={() => void load()}
            />
          ))}
        </ul>
      )}
    </Dialog>
  );
}
