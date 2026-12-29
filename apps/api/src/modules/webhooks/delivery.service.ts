import type { WebhookDelivery } from "@devidian/shared";
import type {
  DeliveriesRepository,
  DeliveryResult,
  QueuedDelivery,
} from "./deliveries.repository.js";
import { PrivateAddressError } from "../../network/public-address.js";
import { bodyFor } from "./webhook-body.js";
import type { SendWebhook } from "./webhook-sender.js";
import { signedHeaders } from "./webhook-signature.js";
import type { WebhookRow, WebhooksRepository } from "./webhooks.repository.js";

export interface DeliveryService {
  // Sends what is due.
  run: (now?: Date) => Promise<void>;
  // Sends one now, without trying again later.
  test: (webhook: WebhookRow, actor: { id: string; name: string }) => Promise<WebhookDelivery>;
  cleanUp: (now?: Date) => Promise<void>;
}

interface DeliveryParts {
  webhooks: Pick<WebhooksRepository, "find" | "update">;
  deliveries: DeliveriesRepository;
  send: SendWebhook;
  onError: (error: unknown) => void;
}

const MINUTE = 60 * 1000;
// How long to wait after each try that fails; about a day in all.
const WAITS = [1, 5, 30, 120, 360, 960].map((minutes) => minutes * MINUTE);
const KEPT_FOR = 30 * 24 * 60 * MINUTE;
// A busy webhook leaves room for the others, and most chats take only a few a second.
const PER_ROUND = 5;
const GONE = 410;

// The words of the system can name what is inside its network.
function reasonOf(error: unknown) {
  if (error instanceof PrivateAddressError) {
    return error.message;
  }
  if (error instanceof Error && error.name === "TimeoutError") {
    return "It took too long to answer";
  }
  return "Could not connect";
}

export function createDeliveryService(parts: DeliveryParts): DeliveryService {
  const { webhooks, deliveries, send } = parts;

  async function attempt(webhook: WebhookRow, { id, payload }: QueuedDelivery) {
    const body = JSON.stringify(bodyFor(webhook.kind, payload));
    let headers = {};
    if (webhook.kind === "json") {
      headers = signedHeaders(webhook.secret, id, body, new Date());
    }
    try {
      return { status: await send({ url: webhook.url, headers, body }), error: null };
    } catch (error) {
      return { status: null, error: reasonOf(error) };
    }
  }

  function resultOf(answer: Pick<DeliveryResult, "status" | "error">, wait?: number) {
    const { status } = answer;
    const result: DeliveryResult = { ...answer, state: "failed", nextAt: null };
    if (status !== null && status >= 200 && status < 300) {
      result.state = "sent";
    } else if (wait !== undefined && status !== GONE) {
      result.state = "waiting";
      result.nextAt = new Date(Date.now() + wait);
    }
    return result;
  }

  async function deliver(webhook: WebhookRow, delivery: QueuedDelivery, wait?: number) {
    const result = resultOf(await attempt(webhook, delivery), wait);
    await deliveries.finish(delivery.id, result);
    if (result.status === GONE) {
      await webhooks.update(webhook.id, { active: false });
      await deliveries.drop(webhook.id);
    }
    return result.state === "sent";
  }

  async function sendDue(webhookId: string, now: Date) {
    for (let sent = 0; sent < PER_ROUND; sent += 1) {
      const webhook = await webhooks.find(webhookId);
      const next = webhook && (await deliveries.claim(webhookId, now));
      if (!next || !(await deliver(webhook, next, WAITS[next.tries - 1]))) {
        return;
      }
    }
  }

  return {
    run: async (now = new Date()) => {
      const rounds = (await deliveries.due(now)).map((id) => sendDue(id, now).catch(parts.onError));
      await Promise.all(rounds);
    },
    test: async (webhook, actor) => {
      const at = new Date();
      const payload = { event: "test" as const, at: at.toISOString(), actor, project: null };
      const lease = new Date(at.getTime() + MINUTE);
      const tried = { tries: 1, triedAt: at, nextAt: lease };
      const entry = { webhookId: webhook.id, subjectId: null, payload, ...tried };
      const [id = ""] = await deliveries.add([entry]);
      await deliver(webhook, { id, tries: 1, payload });
      const made = (await deliveries.list(webhook.id)).find((one) => one.id === id);
      if (!made) {
        throw new Error("Could not read the test");
      }
      return made;
    },
    cleanUp: (now = new Date()) => deliveries.cleanUp(new Date(now.getTime() - KEPT_FOR)),
  };
}
