import { and, asc, eq, gt, pushDevice, session, type Database } from "@devidian/db";
import type { AddPushDeviceInput } from "@devidian/shared";

export interface PushDeviceRow {
  id: string;
  device: AddPushDeviceInput;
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

interface StoredDevice {
  endpoint: string;
  p256dh: string | null;
  auth: string | null;
}

function toStored(device: AddPushDeviceInput): StoredDevice {
  if ("token" in device) {
    return { endpoint: device.token, p256dh: null, auth: null };
  }
  return { endpoint: device.endpoint, ...device.keys };
}

function fromStored({ endpoint, p256dh, auth }: StoredDevice): AddPushDeviceInput {
  if (p256dh === null || auth === null) {
    return { token: endpoint };
  }
  return { endpoint, keys: { p256dh, auth } };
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
      return rows.map(({ device, userAgent }) => ({
        id: device.id,
        sessionId: device.sessionId,
        device: fromStored(device),
        userAgent,
      }));
    },
    save: async (userId, sessionId, device) => {
      const values = { userId, sessionId, ...toStored(device) };
      await db.transaction(async (tx) => {
        // The address of a browser changes now and then; the old one is of no use anymore.
        await tx.delete(pushDevice).where(eq(pushDevice.sessionId, sessionId));
        await tx
          .insert(pushDevice)
          .values(values)
          .onConflictDoUpdate({ target: pushDevice.endpoint, set: values });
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
