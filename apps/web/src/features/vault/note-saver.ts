import { canvasSchema, type Canvas, type Note } from "@devidian/shared";
import { ApiError } from "../../lib/api.js";
import { getNote, saveCanvas, saveNote } from "./vault.api.js";

export type SaveState = "saved" | "unsaved" | "failed" | "changed";

const PAUSE = 800;

interface Saved {
  text: string;
  version: number;
  // Both give the version it has on the server.
  save: (text: string, version: number) => Promise<number>;
  // Undefined when it is gone.
  current: () => Promise<number | undefined>;
}

// Saves something shortly after its last change, one save at a time. It stops when someone else
// changed it, until you choose which one to keep.
function createSaver(first: Saved) {
  let saved = first.text;
  let latest = first.text;
  let { version } = first;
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
      version = await first.save(content, version);
      saved = content;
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
    getText: () => latest,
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
      const current = await first.current();
      if (current === undefined) {
        setState("failed");
        return;
      }
      version = current;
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

export type Saver = ReturnType<typeof createSaver>;

export function createNoteSaver(base: string, { id, content, version }: Note) {
  return createSaver({
    text: content,
    version,
    save: async (text, on) => (await saveNote(base, id, { content: text, version: on })).version,
    current: async () => (await getNote(base, id))?.version,
  });
}

const EMPTY: Canvas = { nodes: [], edges: [] };

// Of the canvas next to the text, as JSON.
export function createCanvasSaver(base: string, { id, canvas, canvasVersion }: Note) {
  return createSaver({
    text: JSON.stringify(canvas ?? EMPTY),
    version: canvasVersion,
    save: async (text, version) => {
      const input = { canvas: canvasSchema.parse(JSON.parse(text)), version };
      return (await saveCanvas(base, id, input)).canvasVersion;
    },
    current: async () => (await getNote(base, id))?.canvasVersion,
  });
}
