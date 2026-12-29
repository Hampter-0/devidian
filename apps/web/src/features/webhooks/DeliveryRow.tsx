import type { WebhookDelivery } from "@devidian/shared";
import { Badge, type BadgeTone } from "../../components/ui/Badge.js";
import { Button } from "../../components/ui/Button.js";
import { showProblem } from "../../components/ui/toasts.js";
import { timeAgo } from "../../lib/time-ago.js";
import { EVENT_LABELS, problemOf } from "./webhook-labels.js";
import { sendAgain } from "./webhooks.api.js";

interface DeliveryRowProps {
  delivery: WebhookDelivery;
  canSend: boolean;
  onSent: () => void;
}

const STATES: Record<WebhookDelivery["state"], { label: string; tone: BadgeTone }> = {
  waiting: { label: "Waiting", tone: "neutral" },
  sent: { label: "Sent", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};

function clockTime(at: string) {
  return new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function detailsOf(delivery: WebhookDelivery) {
  const details = [timeAgo(delivery.createdAt)];
  if (delivery.state === "sent") {
    details.push(`answered ${String(delivery.status)}`);
  } else if (delivery.error !== null || delivery.status !== null) {
    details.push(problemOf(delivery));
  }
  if (delivery.state === "waiting" && delivery.tries > 0 && delivery.nextAt) {
    details.push(`tries again at ${clockTime(delivery.nextAt)}`);
  }
  return details.join(" · ");
}

export function DeliveryRow({ delivery, canSend, onSent }: DeliveryRowProps) {
  const { label, tone } = STATES[delivery.state];

  async function send() {
    try {
      await sendAgain(delivery.id);
      onSent();
    } catch {
      showProblem("Could not send it again");
    }
  }

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <Badge tone={tone} className="w-16 shrink-0 justify-center">
        {label}
      </Badge>
      <div className="min-w-0 flex-1 text-sm">
        <p>{EVENT_LABELS[delivery.event]}</p>
        <p className="text-xs text-text-muted">{detailsOf(delivery)}</p>
      </div>
      {canSend && delivery.state !== "waiting" && (
        <Button variant="ghost" size="sm" onClick={() => void send()}>
          Send again
        </Button>
      )}
    </li>
  );
}
