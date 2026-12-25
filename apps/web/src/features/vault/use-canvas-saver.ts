import { useEffect, useState, useSyncExternalStore } from "react";
import { isFromOthers, type SharedDoc } from "../../lib/live/shared-doc.js";
import { createSharedCanvas } from "./canvas/shared-canvas.js";
import type { Saver } from "./note-saver.js";
import { useKeepSaved } from "./use-keep-saved.js";

// Keeps the canvas of a note saved, also while only its text is on the screen.
export function useCanvasSaver(saver: Saver, { doc }: SharedDoc) {
  const [canvas] = useState(() => createSharedCanvas(doc));
  const state = useSyncExternalStore(saver.subscribe, saver.getState);
  useKeepSaved(saver);

  useEffect(() => {
    const text = () => JSON.stringify(canvas.read());
    saver.follow(text());
    return canvas.subscribe((origin) => {
      if (isFromOthers(origin)) {
        saver.follow(text());
        return;
      }
      saver.change(text());
    });
  }, [canvas, saver]);

  return { canvas, state };
}
