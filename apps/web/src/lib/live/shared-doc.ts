import type { LiveEvent, LiveMessage } from "@devidian/shared";
import {
  applyAwarenessUpdate,
  Awareness,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from "y-protocols/awareness";
import { applyUpdate, Doc, encodeStateAsUpdate } from "yjs";
import { fromBase64, toBase64 } from "./bytes.js";
import { isLineDown, liveId, onLiveState, sendLive, watchPlace } from "./live-connection.js";

const LINE = "line";
// Opening a text doesn't wait any longer than this for others.
const PATIENCE = 1500;

type TextEvent = Extract<LiveEvent, { type: "joined" | "write" | "caret" }>;

export interface SharedDoc {
  // Documents with the same origin can be put together.
  origin: string;
  doc: Doc;
  // Where everyone's cursor is.
  awareness: Awareness;
}

interface SharedDocOptions {
  place: string;
  mayWrite: boolean;
  // Puts what is saved in a document nobody has open yet.
  seed: (doc: Doc) => void;
  // Before the document of the others comes in place of this one.
  onReplace?: () => void;
}

export const isFromOthers = (origin: unknown) => origin === LINE;

// Whether this page is the one to do what only one of them should.
export function isFirstWriter({ doc, awareness }: SharedDoc) {
  const writers = [...awareness.getStates()].filter(([, state]) => state.mayWrite === true);
  return writers.length === 0 || Math.min(...writers.map(([id]) => id)) === doc.clientID;
}

// A document that everyone who has it open changes together. Without a line to the server it
// works for you alone.
export function createSharedDoc({ place, mayWrite, seed, onReplace }: SharedDocOptions) {
  let current: SharedDoc | undefined;
  let stops: (() => void)[] = [];
  let isOpen = false;
  const listeners = new Set<() => void>();

  const send = (message: LiveMessage) => {
    sendLive(message);
  };

  function sendCaret() {
    if (current?.awareness.getLocalState()) {
      const { awareness, doc } = current;
      const update = toBase64(encodeAwarenessUpdate(awareness, [doc.clientID]));
      send({ type: "caret", place, update });
    }
  }

  function start(origin: string, update: string | null) {
    if (current) {
      onReplace?.();
    }
    const doc = new Doc();
    if (update === null) {
      seed(doc);
    } else {
      applyUpdate(doc, fromBase64(update), LINE);
    }
    const awareness = new Awareness(doc);
    awareness.setLocalStateField("line", liveId() ?? null);
    awareness.setLocalStateField("mayWrite", mayWrite);
    doc.on("update", (change: Uint8Array, from: unknown) => {
      if (!isFromOthers(from)) {
        send({ type: "write", place, update: toBase64(change) });
      }
    });
    awareness.on("update", (_changes: unknown, from: unknown) => {
      if (from === "local") {
        sendCaret();
      }
    });
    current?.awareness.destroy();
    current = { origin, doc, awareness };
    for (const listener of listeners) {
      listener();
    }
  }

  function join() {
    if (!liveId()) {
      return;
    }
    let update: string | null = null;
    if (current && mayWrite) {
      update = toBase64(encodeStateAsUpdate(current.doc));
    }
    current?.awareness.setLocalStateField("line", liveId() ?? null);
    send({ type: "join", place, origin: current?.origin ?? null, update });
  }

  function joined({ origin, update }: Extract<TextEvent, { type: "joined" }>) {
    if (origin === null) {
      if (!current) {
        start(crypto.randomUUID(), null);
      }
      return;
    }
    if (update !== null && current?.origin === origin) {
      applyUpdate(current.doc, fromBase64(update), LINE);
      sendCaret();
      return;
    }
    if (update === null && current) {
      // It opened here while the server was still asking around.
      current.origin = origin;
    } else {
      start(origin, update);
    }
    if (update === null && current) {
      send({ type: "write", place, update: toBase64(encodeStateAsUpdate(current.doc)) });
    }
    sendCaret();
  }

  function handle(event: TextEvent) {
    if (event.type === "joined") {
      joined(event);
      return;
    }
    if (!current) {
      return;
    }
    if (event.type === "write") {
      applyUpdate(current.doc, fromBase64(event.update), LINE);
      return;
    }
    const known = current.awareness.getStates().size;
    applyAwarenessUpdate(current.awareness, fromBase64(event.update), LINE);
    if (current.awareness.getStates().size > known) {
      // Someone new, who doesn't know yet where this cursor is.
      sendCaret();
    }
  }

  function keepOnly(lines: Set<string>) {
    if (!current) {
      return;
    }
    const { awareness, doc } = current;
    const gone = [...awareness.getStates()]
      .filter(([id, state]) => id !== doc.clientID && !lines.has(String(state.line)))
      .map(([id]) => id);
    removeAwarenessStates(awareness, gone, LINE);
  }

  return {
    get: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    open: () => {
      isOpen = true;
      const alone = () => {
        if (!current) {
          start(crypto.randomUUID(), null);
        }
      };
      const now = setTimeout(() => {
        if (isLineDown()) {
          alone();
        }
      });
      const later = setTimeout(alone, PATIENCE);
      stops = [
        watchPlace(place, {
          onText: handle,
          onVisitors: (visitors) => {
            keepOnly(new Set(visitors.map(({ id }) => id)));
          },
        }),
        onLiveState(join),
        () => {
          clearTimeout(now);
          clearTimeout(later);
        },
      ];
      join();
    },
    close: () => {
      for (const stop of stops) {
        stop();
      }
      send({ type: "leave", place });
      isOpen = false;
      // It can be opened again right away.
      setTimeout(() => {
        if (!isOpen) {
          current?.awareness.destroy();
        }
      });
    },
  };
}
