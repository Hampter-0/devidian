import {
  and,
  eq,
  exists,
  gt,
  inArray,
  notificationPreference,
  pushDevice,
  session,
  sql,
  user,
  workspace,
  type Database,
  type SQL,
} from "@devidian/db";
import {
  changedSettings,
  notificationChangesSchema,
  type NotificationChangesInput,
} from "@devidian/shared";

export interface PersonRow {
  id: string;
  name: string;
  email: string;
  timezone: string | null;
  role: "owner" | "admin" | "member" | "guest";
  // Whether there is a device to push to.
  canPush: boolean;
  changes: NotificationChangesInput;
}

export interface NotificationSettingsRepository {
  // These people, or everyone.
  people: (ids?: string[]) => Promise<PersonRow[]>;
  defaults: () => Promise<NotificationChangesInput>;
  change: (userId: string, changes: NotificationChangesInput) => Promise<void>;
  reset: (userId: string) => Promise<void>;
  changeDefaults: (changes: NotificationChangesInput) => Promise<void>;
  resetDefaults: () => Promise<void>;
  setBrowserTimezone: (userId: string, timezone: string) => Promise<void>;
}

// Settings from an older version that no longer fit count as not chosen.
const stored = notificationChangesSchema.catch({});

export function createNotificationSettingsRepository(db: Database): NotificationSettingsRepository {
  const devices = db
    .select({ one: sql`1` })
    .from(pushDevice)
    .innerJoin(session, eq(session.id, pushDevice.sessionId))
    .where(and(eq(pushDevice.userId, user.id), gt(session.expiresAt, sql`now()`)));

  async function select(where: SQL | undefined) {
    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        timezone: sql<string | null>`coalesce(${user.timezone}, ${user.browserTimezone})`,
        changes: notificationPreference.settings,
        canPush: sql<boolean>`${exists(devices)}`,
      })
      .from(user)
      .leftJoin(notificationPreference, eq(notificationPreference.userId, user.id))
      .where(where);
    return rows.map((row) => ({ ...row, changes: stored.parse(row.changes ?? {}) }));
  }

  async function defaults() {
    const [row] = await db.select({ changes: workspace.notificationDefaults }).from(workspace);
    return stored.parse(row?.changes ?? {});
  }

  return {
    people: (ids) => {
      if (!ids) {
        return select(undefined);
      }
      if (ids.length === 0) {
        return Promise.resolve([]);
      }
      return select(inArray(user.id, ids));
    },
    defaults,
    change: (userId, changes) =>
      db.transaction(async (tx) => {
        await tx
          .insert(notificationPreference)
          .values({ userId, settings: {} })
          .onConflictDoNothing();
        const [row] = await tx
          .select({ settings: notificationPreference.settings })
          .from(notificationPreference)
          .where(eq(notificationPreference.userId, userId))
          .for("update");
        await tx
          .update(notificationPreference)
          .set({ settings: changedSettings(stored.parse(row?.settings ?? {}), changes) })
          .where(eq(notificationPreference.userId, userId));
      }),
    reset: async (userId) => {
      await db.delete(notificationPreference).where(eq(notificationPreference.userId, userId));
    },
    changeDefaults: async (changes) => {
      const next = changedSettings(await defaults(), changes);
      await db.update(workspace).set({ notificationDefaults: next });
    },
    resetDefaults: async () => {
      await db.update(workspace).set({ notificationDefaults: null });
    },
    setBrowserTimezone: async (userId, timezone) => {
      await db.update(user).set({ browserTimezone: timezone }).where(eq(user.id, userId));
    },
  };
}
