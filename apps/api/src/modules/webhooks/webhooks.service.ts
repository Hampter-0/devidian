import type {
  CreatedWebhook,
  CreateWebhookInput,
  SessionUser,
  UpdateWebhookInput,
  Webhook,
  WebhookDelivery,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { DeliveriesRepository } from "./deliveries.repository.js";
import type { DeliveryService } from "./delivery.service.js";
import { newSecret } from "./webhook-signature.js";
import type { WebhookRow, WebhooksRepository } from "./webhooks.repository.js";

export type WebhookProblem = "not-found" | "not-allowed" | "turned-off";

export interface WebhooksService {
  // Those of a project, or of the workspace without a key.
  list: (actor: SessionUser, key: string | null) => Promise<Webhook[] | WebhookProblem>;
  create: (
    actor: SessionUser,
    key: string | null,
    input: CreateWebhookInput,
  ) => Promise<CreatedWebhook | WebhookProblem>;
  update: (
    actor: SessionUser,
    id: string,
    input: UpdateWebhookInput,
  ) => Promise<Webhook | WebhookProblem>;
  remove: (actor: SessionUser, id: string) => Promise<WebhookProblem | undefined>;
  // Replaces the old one, which stops working.
  newSecret: (actor: SessionUser, id: string) => Promise<{ secret: string } | WebhookProblem>;
  deliveries: (actor: SessionUser, id: string) => Promise<WebhookDelivery[] | WebhookProblem>;
  sendAgain: (actor: SessionUser, deliveryId: string) => Promise<WebhookProblem | undefined>;
  test: (actor: SessionUser, id: string) => Promise<WebhookDelivery | WebhookProblem>;
}

interface WebhooksParts {
  webhooks: WebhooksRepository;
  deliveries: DeliveriesRepository;
  delivery: Pick<DeliveryService, "test">;
  projects: Pick<ProjectsRepository, "findVisible">;
  access: Pick<TaskAccessRepository, "ownerOf">;
}

const isAdmin = ({ role }: SessionUser) => role === "owner" || role === "admin";

// Those of a project belong to everyone in it, like the rest of its settings. Those of the
// workspace belong to the admins, but only its creator can change where one sends to, because it
// tells what that person can see.
export function createWebhooksService(parts: WebhooksParts): WebhooksService {
  const { webhooks, deliveries, delivery, projects, access } = parts;

  function mayEdit(actor: SessionUser, { projectKey, createdById }: WebhookRow) {
    return projectKey !== null || createdById === actor.id;
  }

  function toWebhook(actor: SessionUser, row: WebhookRow): Webhook {
    const { id, name, kind, url, events, active, creator, last } = row;
    const host = new URL(url).host;
    return { id, name, kind, host, events, active, creator, last, mayEdit: mayEdit(actor, row) };
  }

  // The id of the project, or null for the workspace.
  async function placeOf(actor: SessionUser, key: string | null) {
    if (key === null) {
      if (!isAdmin(actor)) {
        return "not-allowed";
      }
      return { projectId: null };
    }
    const project = await projects.findVisible(actor.id, key.toUpperCase());
    if (!project || (await access.ownerOf(project.id))) {
      return "not-found";
    }
    return { projectId: project.id };
  }

  async function open(actor: SessionUser, id: string) {
    const row = await webhooks.find(id);
    if (!row || typeof (await placeOf(actor, row.projectKey)) === "string") {
      return undefined;
    }
    return row;
  }

  async function openAsEditor(actor: SessionUser, id: string) {
    const row = await open(actor, id);
    if (!row) {
      return "not-found";
    }
    if (!mayEdit(actor, row)) {
      return "not-allowed";
    }
    return row;
  }

  async function shown(actor: SessionUser, id: string) {
    const row = await webhooks.find(id);
    if (!row) {
      return "not-found";
    }
    return toWebhook(actor, row);
  }

  return {
    list: async (actor, key) => {
      const place = await placeOf(actor, key);
      if (typeof place === "string") {
        return place;
      }
      const rows = await webhooks.list(place.projectId);
      return rows.map((row) => toWebhook(actor, row));
    },
    create: async (actor, key, input) => {
      const place = await placeOf(actor, key);
      if (typeof place === "string") {
        return place;
      }
      const secret = newSecret();
      const id = await webhooks.create({ ...input, ...place, secret, createdById: actor.id });
      const webhook = await shown(actor, id);
      if (typeof webhook === "string") {
        return webhook;
      }
      if (input.kind !== "json") {
        return { webhook, secret: null };
      }
      return { webhook, secret };
    },
    update: async (actor, id, { active, ...changes }) => {
      const row = await open(actor, id);
      if (!row) {
        return "not-found";
      }
      if (Object.keys(changes).length > 0 && !mayEdit(actor, row)) {
        return "not-allowed";
      }
      await webhooks.update(id, { ...changes, active: active ?? row.active });
      if (active === false) {
        await deliveries.drop(id);
      }
      return shown(actor, id);
    },
    remove: async (actor, id) => {
      if (!(await open(actor, id))) {
        return "not-found";
      }
      await webhooks.remove(id);
      return undefined;
    },
    newSecret: async (actor, id) => {
      const row = await openAsEditor(actor, id);
      if (typeof row === "string") {
        return row;
      }
      const secret = newSecret();
      await webhooks.update(id, { secret });
      return { secret };
    },
    deliveries: async (actor, id) => {
      if (!(await open(actor, id))) {
        return "not-found";
      }
      return deliveries.list(id);
    },
    sendAgain: async (actor, deliveryId) => {
      const webhookId = await deliveries.webhookOf(deliveryId);
      const row = webhookId && (await open(actor, webhookId));
      if (!row) {
        return "not-found";
      }
      if (!row.active) {
        return "turned-off";
      }
      await deliveries.again(deliveryId, new Date());
      return undefined;
    },
    test: async (actor, id) => {
      const row = await open(actor, id);
      if (!row) {
        return "not-found";
      }
      return delivery.test(row, { id: actor.id, name: actor.name });
    },
  };
}
