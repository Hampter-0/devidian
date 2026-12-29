import type { Database } from "@devidian/db";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TasksRepository } from "../tasks/tasks.repository.js";
import { createDeliveriesRepository } from "./deliveries.repository.js";
import { createDeliveryService } from "./delivery.service.js";
import { createWebhookEvents } from "./webhook-events.js";
import type { SendWebhook } from "./webhook-sender.js";
import { createWebhooksRepository } from "./webhooks.repository.js";
import { createWebhooksService } from "./webhooks.service.js";

interface CreateWebhooksParts {
  env: Env;
  logger: Logger;
  send: SendWebhook;
  projects: ProjectsRepository;
  access: TaskAccessRepository;
  tasks: TasksRepository;
  sections: SectionsRepository;
}

export function createWebhooks(db: Database, parts: CreateWebhooksParts) {
  const { env, logger, send, projects, access, tasks, sections } = parts;
  const webhooks = createWebhooksRepository(db);
  const deliveries = createDeliveriesRepository(db);
  const webhookDelivery = createDeliveryService({
    webhooks,
    deliveries,
    send,
    onError: (error) => {
      logger.error(error, "could not run a webhook");
    },
  });
  return {
    events: createWebhookEvents({
      webhooks,
      deliveries,
      access,
      tasks,
      sections,
      appUrl: env.APP_URL,
      onError: (error) => {
        logger.error(error, "could not tell the webhooks about a change");
      },
    }),
    services: {
      webhookDelivery,
      webhooks: createWebhooksService({
        webhooks,
        deliveries,
        delivery: webhookDelivery,
        projects,
        access,
      }),
    },
  };
}

export type WebhookServices = ReturnType<typeof createWebhooks>["services"];
