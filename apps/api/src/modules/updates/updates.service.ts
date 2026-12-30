import type { UpdateChannel, Updates } from "@devidian/shared";
import {
  mainName,
  newestOnMain,
  newestRelease,
  type AskGithub,
  type Published,
} from "./published-versions.js";

export interface UpdatesService {
  status: () => Updates;
  check: (now?: Date) => Promise<Updates>;
}

interface UpdatesParts {
  channel: UpdateChannel;
  version: string;
  commit: string | undefined;
  ask: AskGithub;
  onError: (error: unknown) => void;
}

// GitHub answers a server without an account 60 times an hour.
const PAUSE = 60_000;

export function createUpdatesService(parts: UpdatesParts): UpdatesService {
  const { channel, version, commit, ask, onError } = parts;
  const followsMain = channel === "main" && commit !== undefined;
  let published: Published = { latest: null, isNew: false, changes: [] };
  let checkedAt: Date | null = null;
  let problem: string | null = null;

  function installed() {
    if (followsMain) {
      return `${version} - ${mainName(commit)}`;
    }
    return version;
  }

  function look() {
    if (followsMain) {
      return newestOnMain(ask, commit);
    }
    return newestRelease(ask, version);
  }

  function status(): Updates {
    return {
      channel,
      installed: installed(),
      ...published,
      checkedAt: checkedAt?.toISOString() ?? null,
      problem,
    };
  }

  return {
    status,
    check: async (now = new Date()) => {
      if (checkedAt && now.getTime() - checkedAt.getTime() < PAUSE) {
        return status();
      }
      try {
        published = await look();
        checkedAt = now;
        problem = null;
      } catch (error) {
        onError(error);
        problem = "Could not ask GitHub for the newest version. Try again later.";
      }
      return status();
    },
  };
}
