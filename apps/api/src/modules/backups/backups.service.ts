import type { Backups } from "@devidian/shared";
import type { BackupStore } from "./backup-store.js";
import type { PgTools } from "./pg-tools.js";

export interface BackupsService {
  status: () => Promise<Backups>;
  // Makes one when the time of day for it has passed since the last one.
  run: (now?: Date) => Promise<void>;
  // False when it can't, or when one is being made already.
  start: () => Promise<boolean>;
}

interface BackupsParts {
  store: BackupStore;
  tools: Pick<PgTools, "available">;
  // None turns backups off.
  kept: number;
  time: string;
  onError: (error: unknown) => void;
}

const HOUR = 60 * 60 * 1000;

// The last moment before now that it was this time on the clock of the server.
function lastMoment(time: string, now: Date) {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const moment = new Date(now);
  moment.setHours(hours, minutes, 0, 0);
  if (moment > now) {
    moment.setDate(moment.getDate() - 1);
  }
  return moment;
}

export function createBackupsService(parts: BackupsParts): BackupsService {
  const { store, tools, kept, time, onError } = parts;
  let running = false;

  async function stateNow(): Promise<Backups["state"]> {
    if (kept === 0) {
      return "off";
    }
    if (!(await tools.available())) {
      return "no-program";
    }
    return "on";
  }

  async function make(now: Date) {
    running = true;
    try {
      await store.make(now);
      await store.setFailed(undefined);
      await store.prune(kept);
    } catch (error) {
      onError(error);
      await store.setFailed(now).catch(onError);
    }
    running = false;
  }

  return {
    status: async () => {
      const [state, all, failedAt] = await Promise.all([
        stateNow(),
        store.list(),
        store.failedAt(),
      ]);
      const [last] = all;
      return {
        state,
        running,
        last: (last && { madeAt: last.madeAt.toISOString(), bytes: last.bytes }) ?? null,
        failedAt: failedAt?.toISOString() ?? null,
        count: all.length,
        kept,
        time,
      };
    },
    run: async (now = new Date()) => {
      if (running || (await stateNow()) !== "on") {
        return;
      }
      const [last] = await store.list();
      const failedAt = await store.failedAt();
      const isDue = !last || last.madeAt < lastMoment(time, now);
      // After a failure it tries again, but not all the time.
      const waits = failedAt !== undefined && now.getTime() - failedAt.getTime() < HOUR;
      if (isDue && !waits) {
        await make(now);
      }
    },
    start: async () => {
      if (running || (await stateNow()) !== "on") {
        return false;
      }
      void make(new Date());
      return true;
    },
  };
}
