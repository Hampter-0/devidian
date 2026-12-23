import type { Note } from "@devidian/shared";
import { ApiError } from "../../lib/api.js";
import { getNote, saveNote } from "./vault.api.js";

export type SaveState = "saved" | "unsaved" | "failed" | "changed";

const PAUSE = 800;

// Saves a note shortly after you stop typing, one save at a time. It stops when someone else
// changed the note, until you choose which text to keep.
export function createNoteSaver(base: string, note: Note) {
  let saved = note.content;
  let latest = note.content;
  let version = note.version;
  let state: SaveState = "saved";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  const listeners = new Set<() => void>();

  function setState(next: SaveState) {
    state = next;
    for (const listener of listeners) {
      listener();
    }
  }

  async function send() {
    const content = latest;
    try {
      const result = await saveNote(base, note.id, { content, version });
      saved = content;
      version = result.version;
      if (latest === saved) {
        setState("saved");
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setState("changed");
        return;
      }
      setState("failed");
    }
  }

  // Whether everything is on the server when it is done.
  async function flush(): Promise<boolean> {
    clearTimeout(timer);
    // More than one can wait here; each looks again, as another may have started a save.
    while (running) {
      await running;
    }
    if (latest === saved) {
      setState("saved");
      return true;
    }
    if (state === "changed") {
      return false;
    }
    running = send().finally(() => {
      running = undefined;
    });
    await running;
    return latest === saved;
  }

  return {
    flush,
    getState: () => state,
    getVersion: () => version,
    isDirty: () => latest !== saved,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    change: (text: string) => {
      latest = text;
      if (state === "changed") {
        return;
      }
      clearTimeout(timer);
      setState("unsaved");
      timer = setTimeout(() => void flush(), PAUSE);
    },
    // Puts this text over the one someone else saved.
    keepMine: async () => {
      const current = await getNote(base, note.id);
      if (!current) {
        setState("failed");
        return;
      }
      version = current.version;
      setState("unsaved");
      await flush();
    },
    // Forgets this text, for when the other one is shown.
    discard: () => {
      clearTimeout(timer);
      latest = saved;
    },
  };
}

export type NoteSaver = ReturnType<typeof createNoteSaver>;
