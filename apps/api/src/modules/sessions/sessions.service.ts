import type { ActiveSession } from "@devidian/shared";
import type { Auth } from "../auth/auth.js";
import { describeDevice } from "./device-label.js";
import type { SessionRow, SessionsRepository } from "./sessions.repository.js";

// "current": signing out here goes through the normal sign-out.
export type SignOutResult = "ok" | "not-found" | "current";

export interface SessionsService {
  list: (headers: Headers) => Promise<ActiveSession[]>;
  signOut: (headers: Headers, sessionId: string) => Promise<SignOutResult>;
  signOutOthers: (headers: Headers) => Promise<void>;
}

function toActiveSession(row: SessionRow, currentId: string): ActiveSession {
  const { label, mobile } = describeDevice(row.userAgent);
  return {
    id: row.id,
    device: label,
    mobile,
    ipAddress: row.ipAddress,
    lastActiveAt: row.updatedAt.toISOString(),
    current: row.id === currentId,
  };
}

export function createSessionsService(auth: Auth, repository: SessionsRepository): SessionsService {
  async function currentSession(headers: Headers) {
    const found = await auth.api.getSession({ headers });
    if (!found) {
      throw new Error("Sessions service used without a session");
    }
    return found.session;
  }

  return {
    list: async (headers) => {
      const current = await currentSession(headers);
      const rows = await repository.listActive(current.userId);
      return rows.map((row) => toActiveSession(row, current.id));
    },
    signOut: async (headers, sessionId) => {
      const current = await currentSession(headers);
      if (sessionId === current.id) {
        return "current";
      }
      if (!(await repository.remove(current.userId, sessionId))) {
        return "not-found";
      }
      return "ok";
    },
    signOutOthers: async (headers) => {
      await auth.api.revokeOtherSessions({ headers });
    },
  };
}
