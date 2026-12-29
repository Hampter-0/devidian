import {
  and,
  asc,
  desc,
  eq,
  inArray,
  lt,
  lte,
  ne,
  sql,
  webhook,
  webhookDelivery,
  type Database,
} from "@devidian/db";
import type { WebhookDelivery } from "@devidian/shared";
import type { WebhookPayload } from "./webhook-payload.js";

export interface QueuedDelivery {
  id: string;
  tries: number;
  payload: WebhookPayload;
}

export interface NewDelivery {
  webhookId: string;
  subjectId: string | null;
  payload: WebhookPayload;
  nextAt: Date;
  tries?: number;
  triedAt?: Date;
}

export interface DeliveryResult {
  state: WebhookDelivery["state"];
  status: number | null;
  error: string | null;
  nextAt: Date | null;
}

export interface DeliveriesRepository {
  add: (deliveries: NewDelivery[]) => Promise<string[]>;
  // The newest ones of a webhook.
  list: (webhookId: string) => Promise<WebhookDelivery[]>;
  webhookOf: (id: string) => Promise<string | undefined>;
  // What is about this and was never tried yet.
  untried: (subjectId: string) => Promise<(QueuedDelivery & { webhookId: string })[]>;
  // False when it went out in the meantime.
  rewrite: (id: string, payload: WebhookPayload) => Promise<boolean>;
  // Sends what waits about this now, so it still comes before what happens next.
  hurry: (subjectId: string, now: Date) => Promise<void>;
  // The webhooks that have something to send now.
  due: (now: Date) => Promise<string[]>;
  // Takes the oldest, so no other server sends it too. It comes back if this one stops halfway.
  claim: (webhookId: string, now: Date) => Promise<QueuedDelivery | undefined>;
  finish: (id: string, result: DeliveryResult) => Promise<void>;
  // False when it is waiting already.
  again: (id: string, now: Date) => Promise<boolean>;
  // Gives up on what waits for a webhook that is turned off.
  drop: (webhookId: string) => Promise<void>;
  cleanUp: (before: Date) => Promise<void>;
}

const SHOWN = 50;
const LEASE = 5 * 60 * 1000;

export function createDeliveriesRepository(db: Database): DeliveriesRepository {
  const waiting = eq(webhookDelivery.state, "waiting");

  return {
    add: async (deliveries) => {
      if (deliveries.length === 0) {
        return [];
      }
      const rows = await db
        .insert(webhookDelivery)
        .values(deliveries.map((one) => ({ ...one, event: one.payload.event })))
        .returning({ id: webhookDelivery.id });
      return rows.map(({ id }) => id);
    },
    list: async (webhookId) => {
      const rows = await db
        .select()
        .from(webhookDelivery)
        .where(eq(webhookDelivery.webhookId, webhookId))
        .orderBy(desc(webhookDelivery.createdAt))
        .limit(SHOWN);
      return rows.map((row) => ({
        id: row.id,
        event: row.event as WebhookDelivery["event"],
        state: row.state,
        status: row.status,
        error: row.error,
        tries: row.tries,
        createdAt: row.createdAt.toISOString(),
        nextAt: row.nextAt?.toISOString() ?? null,
      }));
    },
    webhookOf: async (id) => {
      const [row] = await db
        .select({ webhookId: webhookDelivery.webhookId })
        .from(webhookDelivery)
        .where(eq(webhookDelivery.id, id));
      return row?.webhookId;
    },
    untried: async (subjectId) => {
      const rows = await db
        .select()
        .from(webhookDelivery)
        .where(and(eq(webhookDelivery.subjectId, subjectId), waiting, eq(webhookDelivery.tries, 0)))
        .orderBy(asc(webhookDelivery.createdAt));
      return rows.map(({ id, webhookId, tries, payload }) => ({
        id,
        webhookId,
        tries,
        payload: payload as WebhookPayload,
      }));
    },
    rewrite: async (id, payload) => {
      const rows = await db
        .update(webhookDelivery)
        .set({ payload })
        .where(and(eq(webhookDelivery.id, id), waiting, eq(webhookDelivery.tries, 0)))
        .returning({ id: webhookDelivery.id });
      return rows.length > 0;
    },
    hurry: async (subjectId, now) => {
      await db
        .update(webhookDelivery)
        .set({ nextAt: now })
        .where(
          and(eq(webhookDelivery.subjectId, subjectId), waiting, eq(webhookDelivery.tries, 0)),
        );
    },
    due: async (now) => {
      const rows = await db
        .selectDistinct({ id: webhookDelivery.webhookId })
        .from(webhookDelivery)
        .where(and(waiting, lte(webhookDelivery.nextAt, now)));
      return rows.map(({ id }) => id);
    },
    claim: async (webhookId, now) => {
      const oldest = db
        .select({ id: webhookDelivery.id })
        .from(webhookDelivery)
        .innerJoin(webhook, and(eq(webhook.id, webhookDelivery.webhookId), webhook.active))
        .where(
          and(eq(webhookDelivery.webhookId, webhookId), waiting, lte(webhookDelivery.nextAt, now)),
        )
        .orderBy(asc(webhookDelivery.createdAt))
        .limit(1)
        .for("update", { of: webhookDelivery, skipLocked: true });
      const [row] = await db
        .update(webhookDelivery)
        .set({
          tries: sql`${webhookDelivery.tries} + 1`,
          triedAt: now,
          nextAt: new Date(now.getTime() + LEASE),
        })
        .where(inArray(webhookDelivery.id, oldest))
        .returning();
      return row && { id: row.id, tries: row.tries, payload: row.payload as WebhookPayload };
    },
    finish: async (id, result) => {
      await db.update(webhookDelivery).set(result).where(eq(webhookDelivery.id, id));
    },
    again: async (id, now) => {
      const rows = await db
        .update(webhookDelivery)
        .set({ state: "waiting", tries: 0, nextAt: now })
        .where(and(eq(webhookDelivery.id, id), ne(webhookDelivery.state, "waiting")))
        .returning({ id: webhookDelivery.id });
      return rows.length > 0;
    },
    drop: async (webhookId) => {
      await db
        .update(webhookDelivery)
        .set({ state: "failed", error: "The webhook was turned off", nextAt: null })
        .where(and(eq(webhookDelivery.webhookId, webhookId), waiting));
    },
    cleanUp: async (before) => {
      await db
        .delete(webhookDelivery)
        .where(and(ne(webhookDelivery.state, "waiting"), lt(webhookDelivery.createdAt, before)));
    },
  };
}
