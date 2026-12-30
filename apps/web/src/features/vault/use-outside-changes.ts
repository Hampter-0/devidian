import type { Note, OpenNote } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent } from "react";
import type { RichTextState } from "../../components/ui/rich-text/use-rich-text.js";
import { isFirstWriter } from "../../lib/live/shared-doc.js";
import { watchTogether } from "../../lib/live/watch-together.js";
import { EMPTY_CANVAS, type SharedCanvas } from "./canvas/shared-canvas.js";
import type { SharedNote } from "./use-shared-note.js";
import { getNote } from "./vault.api.js";

// So whoever saved it can tell the others first.
const PATIENCE = 1500;

interface OpenedNote {
  base: string;
  note: OpenNote;
  shared: SharedNote;
  text: RichTextState;
  canvas: SharedCanvas;
}

// Brings in what was saved without writing in the note, such as a link that got another name or
// an older version that was put back.
export function useOutsideChanges({ base, note, shared, text, canvas }: OpenedNote) {
  const router = useRouter();
  const { savers, doc } = shared;

  function bringIn(now: Note) {
    if (now.version > savers.text.getVersion()) {
      savers.text.adopt(text.replace(now.content), now.version);
    }
    if (now.canvasVersion > savers.canvas.getVersion()) {
      canvas.replace(now.canvas ?? EMPTY_CANVAS);
      savers.canvas.adopt(JSON.stringify(canvas.read()), now.canvasVersion);
    }
  }

  const isUnsaved = () => savers.text.isDirty() || savers.canvas.isDirty();

  // Whether there is nothing left to bring in.
  const load = useEffectEvent(async () => {
    if (!isFirstWriter(doc)) {
      return true;
    }
    if (isUnsaved()) {
      return false;
    }
    const now = await getNote(base, note.id).catch(() => undefined);
    if (isUnsaved()) {
      return false;
    }
    if (now) {
      bringIn(now);
    }
    return true;
  });
  // Nobody else has it open to tell about a save, so there is nothing to wait for.
  const patience = useEffectEvent(() => {
    if (doc.awareness.getStates().size > 1) {
      return PATIENCE;
    }
    return 0;
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;
    function later(wait: number) {
      timer ??= setTimeout(() => {
        timer = undefined;
        void load().then((done) => {
          if (!done && !closed) {
            later(PATIENCE);
          }
        });
      }, wait);
    }
    const stops = [`note:${note.id}`, `canvas:${note.id}`].map((place) =>
      watchTogether(place, () => {
        later(patience());
      }),
    );
    return () => {
      closed = true;
      clearTimeout(timer);
      stops.forEach((stop) => {
        stop();
      });
    };
  }, [note.id]);

  const follow = useEffectEvent(() => {
    // What isn't saved yet asks which one to keep, once it is sent.
    if (isFirstWriter(doc) && !isUnsaved()) {
      bringIn(note);
    }
  });
  const { version, canvasVersion } = note;
  useEffect(() => {
    const timer = setTimeout(follow, PATIENCE);
    return () => {
      clearTimeout(timer);
    };
  }, [version, canvasVersion]);

  // Shows both as they are on the server.
  return async () => {
    const now = await getNote(base, note.id).catch(() => undefined);
    if (now) {
      bringIn(now);
    }
    await router.invalidate();
  };
}
