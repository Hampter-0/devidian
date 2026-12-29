import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createTestDatabase } from "@devidian/db/testing";
import type { AddPushDeviceInput, PushMessage } from "@devidian/shared";
import { parseEnv } from "../config/env.js";
import { buildServer } from "../server.js";
import { createLogger } from "../config/logger.js";
import { createServices, type Services } from "../services.js";
import type { PushResult, SendPush } from "../modules/push/push-sender.js";
import type { WebhookRequest } from "../modules/webhooks/webhook-sender.js";
import { fakeGitlab } from "./fake-gitlab.js";
import { createTestMailer } from "./test-mailer.js";

export const testEnv = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgres://localhost:5432/devidian",
  AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
});

export async function createTestServer(overrides: Partial<Services> = {}, baseEnv = testEnv) {
  const dataDir = mkdtempSync(join(tmpdir(), "devidian-data-"));
  const env = { ...baseEnv, DATA_DIR: dataDir };
  const database = await createTestDatabase();
  const logger = createLogger(env);
  const { mailer, sent: emails } = createTestMailer();
  const pushes: { device: AddPushDeviceInput; message: PushMessage }[] = [];
  const push: { result: PushResult | "error" } = { result: "sent" };
  const sendPush: SendPush = (device, message) => {
    if (push.result === "error") {
      return Promise.reject(new Error("The push service is down"));
    }
    pushes.push({ device, message });
    return Promise.resolve(push.result);
  };
  const posts: WebhookRequest[] = [];
  const webhook: { answer: number | "nothing" } = { answer: 200 };
  const sendWebhook = (request: WebhookRequest) => {
    posts.push(request);
    if (webhook.answer === "nothing") {
      return Promise.reject(new Error("connect ECONNREFUSED 10.0.0.7:80"));
    }
    return Promise.resolve(webhook.answer);
  };
  const { project: gitlab, ask } = fakeGitlab();
  const services = {
    ...createServices(database.db, env, logger, mailer, sendPush, sendWebhook, ask),
    ...overrides,
  };
  const app = await buildServer(env, services, logger);

  app.addHook("onClose", async () => {
    await database.close();
    rmSync(dataDir, { recursive: true, force: true });
  });

  return { app, services, db: database.db, dataDir, emails, pushes, push, posts, webhook, gitlab };
}
