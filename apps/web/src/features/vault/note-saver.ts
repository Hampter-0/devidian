import { canvasSchema, type Canvas, type Note } from "@devidian/shared";
import { ApiError } from "../../lib/api.js";
import { getNote, saveCanvas, saveNote } from "./vault.api.js";

export type SaveState = "saved" | "unsaved" | "failed" | "changed";

const PAUSE = 800;
// How long the page that saved something has to say so.
const PATIENCE = 1000;
const LOOK_EVERY = 100;
// What someone wrote is saved here when they went away before they could.
const BACKUP = 5000;

interface Saved {
  text: string;
  version: number;
  mayWrite: boolean;
  // Both give the version it has on the server.
  save: (text: string, version: number) => Promise<number>;
  // Its version there now; undefined when it is gone.
  current: () => Promise<number | undefined>;
}

const pause = (time: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, time);
  });

const isConflict = (error: unknown) => error instanceof ApiError && error.status === 409;

// Saves something shortly after its last change, one save at a time. Others who have it open save
// it too. When it was changed outside of them it stops, until you choose which one to keep.
function createSaver(first: Saved) {
  // Undefined when nobody knows whether this text is on the server.
  let saved: string | undefined = first.text;
  let latest = first.text;
  let { version } = first;
  let state: SaveState = "saved";
  let edited = false;
  let followed = false;
  let leftover: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let backup: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  const listeners = new Set<() => void>();

  function setState(next: SaveState) {
    state = next;
    for (const listener of listeners) {
      listener();
    }
  }

  async function savedByOthers(since: number) {
    const end = Date.now() + PATIENCE;
    while (version === since && Date.now() < end) {
      await pause(LOOK_EVERY);
    }
    return version > since;
  }

  async function store() {
    const text = latest;
    const since = version;
    try {
      version = await first.save(text, since);
    } catch (error) {
      if (isConflict(error) && (await savedByOthers(since))) {
        await store();
        return;
      }
      throw error;
    }
    saved = text;
  }

  async function send() {
    clearTimeout(backup);
    try {
      await store();
      if (latest === saved) {
        setState("saved");
        return;
      }
      setState(state);
    } catch (error) {
      if (isConflict(error)) {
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
    isEdited: () => edited,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    change: (text: string) => {
      latest = text;
      edited = true;
      if (state === "changed") {
        return;
      }
      clearTimeout(timer);
      setState("unsaved");
      timer = setTimeout(() => void flush(), PAUSE);
    },
    // The text after someone else changed it, who saves that as well.
    follow: (text: string) => {
      if (followed && text === latest) {
        return;
      }
      if (latest === saved) {
        saved = text;
      }
      latest = text;
      clearTimeout(backup);
      if (followed && first.mayWrite) {
        backup = setTimeout(
          () => {
            saved = undefined;
            void flush();
          },
          BACKUP + Math.random() * BACKUP,
        );
      }
      followed = true;
    },
    // Someone else saved it.
    reached: (next: number) => {
      if (next > version) {
        version = next;
        clearTimeout(backup);
      }
    },
    // This is what the server has now.
    adopt: (text: string, next: number) => {
      clearTimeout(timer);
      clearTimeout(backup);
      latest = text;
      saved = text;
      version = next;
      setState("saved");
    },
    // The others go on with another text, so what wasn't saved here is set apart.
    part: () => {
      clearTimeout(timer);
      clearTimeout(backup);
      if (latest !== saved && saved !== undefined) {
        leftover = latest;
      }
      saved = latest;
      followed = false;
      setState("saved");
    },
    takeLeftover: () => {
      const text = leftover;
      leftover = undefined;
      return text;
    },
    // Puts this text over the one someone else saved.
    keepMine: async () => {
      const current = await first.current().catch(() => undefined);
      if (current === undefined) {
        setState("failed");
        return;
      }
      version = current;
      setState("unsaved");
      await flush();
    },
    // Leaves the rest to who still has it open.
    rest: () => {
      clearTimeout(backup);
    },
  };
}

export type Saver = ReturnType<typeof createSaver>;

export function createNoteSaver(base: string, { id, content, version }: Note, mayWrite: boolean) {
  return createSaver({
    text: content,
    version,
    mayWrite,
    save: async (text, on) => (await saveNote(base, id, { content: text, version: on })).version,
    current: async () => (await getNote(base, id))?.version,
  });
}

const EMPTY: Canvas = { nodes: [], edges: [] };

// Of the canvas next to the text, as JSON.
export function createCanvasSaver(
  base: string,
  { id, canvas, canvasVersion }: Note,
  mayWrite: boolean,
) {
  return createSaver({
    text: JSON.stringify(canvas ?? EMPTY),
    version: canvasVersion,
    mayWrite,
    save: async (text, version) => {
      const input = { canvas: canvasSchema.parse(JSON.parse(text)), version };
      return (await saveCanvas(base, id, input)).canvasVersion;
    },
    current: async () => (await getNote(base, id))?.canvasVersion,
  });
}
