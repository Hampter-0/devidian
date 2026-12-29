import { and, asc, eq, gt, pushDevice, session, type Database } from "@devidian/db";
import type { AddPushDeviceInput } from "@devidian/shared";

export interface PushDeviceRow extends AddPushDeviceInput {
  id: string;
  sessionId: string;
  userAgent: string | null;
}

export interface PushRepository {
  // Only where they are still signed in.
  devices: (userId: string) => Promise<PushDeviceRow[]>;
  // A browser has one address, which moves along to whoever signs in there.
  save: (userId: string, sessionId: string, device: AddPushDeviceInput) => Promise<void>;
  removeOfSession: (sessionId: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function createPushRepository(db: Database): PushRepository {
  return {
    devices: async (userId) => {
      const rows = await db
        .select({ device: pushDevice, userAgent: session.userAgent })
        .from(pushDevice)
        .innerJoin(session, eq(session.id, pushDevice.sessionId))
        .where(and(eq(pushDevice.userId, userId), gt(session.expiresAt, new Date())))
        .orderBy(asc(pushDevice.createdAt));
      return rows.map(({ device: { id, sessionId, endpoint, p256dh, auth }, userAgent }) => ({
        id,
        sessionId,
        endpoint,
        keys: { p256dh, auth },
        userAgent,
      }));
    },
    save: async (userId, sessionId, { endpoint, keys }) => {
      const owner = { userId, sessionId, ...keys };
      await db.transaction(async (tx) => {
        // The address of a browser changes now and then; the old one is of no use anymore.
        await tx.delete(pushDevice).where(eq(pushDevice.sessionId, sessionId));
        await tx
          .insert(pushDevice)
          .values({ ...owner, endpoint })
          .onConflictDoUpdate({ target: pushDevice.endpoint, set: owner });
      });
    },
    removeOfSession: async (sessionId) => {
      await db.delete(pushDevice).where(eq(pushDevice.sessionId, sessionId));
    },
    remove: async (id) => {
      await db.delete(pushDevice).where(eq(pushDevice.id, id));
    },
  };
}
