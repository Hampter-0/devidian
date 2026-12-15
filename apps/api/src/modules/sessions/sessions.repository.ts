import { and, desc, eq, gt, knownDevice, session, type Database } from "@devidian/db";

export interface SessionRow {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  updatedAt: Date;
}

export interface SessionsRepository {
  listActive: (userId: string) => Promise<SessionRow[]>;
  remove: (userId: string, sessionId: string) => Promise<boolean>;
}

export interface KnownDevices {
  isKnown: (userId: string, deviceId: string) => Promise<boolean>;
  hasAny: (userId: string) => Promise<boolean>;
  add: (userId: string) => Promise<string>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createSessionsRepository(db: Database): SessionsRepository {
  return {
    listActive: (userId) =>
      db
        .select({
          id: session.id,
          userAgent: session.userAgent,
          ipAddress: session.ipAddress,
          updatedAt: session.updatedAt,
        })
        .from(session)
        .where(and(eq(session.userId, userId), gt(session.expiresAt, new Date())))
        .orderBy(desc(session.updatedAt)),
    remove: async (userId, sessionId) => {
      if (!UUID.test(sessionId)) {
        return false;
      }
      const removed = await db
        .delete(session)
        .where(and(eq(session.id, sessionId), eq(session.userId, userId)))
        .returning({ id: session.id });
      return removed.length > 0;
    },
  };
}

export function createKnownDevices(db: Database): KnownDevices {
  return {
    isKnown: async (userId, deviceId) => {
      if (!UUID.test(deviceId)) {
        return false;
      }
      const rows = await db
        .update(knownDevice)
        .set({ updatedAt: new Date() })
        .where(and(eq(knownDevice.id, deviceId), eq(knownDevice.userId, userId)))
        .returning({ id: knownDevice.id });
      return rows.length > 0;
    },
    hasAny: async (userId) => {
      const rows = await db
        .select({ id: knownDevice.id })
        .from(knownDevice)
        .where(eq(knownDevice.userId, userId))
        .limit(1);
      return rows.length > 0;
    },
    add: async (userId) => {
      const [row] = await db
        .insert(knownDevice)
        .values({ userId })
        .returning({ id: knownDevice.id });
      if (!row) {
        throw new Error("Could not store the device");
      }
      return row.id;
    },
  };
}
