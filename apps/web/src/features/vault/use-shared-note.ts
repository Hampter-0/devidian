import { allows, type Note } from "@devidian/shared";
import { getRouteApi } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useSharedDoc } from "../../lib/live/use-shared-doc.js";
import { personColor } from "../../lib/person-color.js";
import { seedNote, shareVersions } from "./note-doc.js";
import { createCanvasSaver, createNoteSaver } from "./note-saver.js";

const app = getRouteApi("/_app");

// The text and the canvas of a note as everyone who has it open changes them, and what keeps
// them saved. The document is undefined until it is there.
export function useSharedNote(base: string, note: Note) {
  const { user } = app.useRouteContext();
  const mayWrite = allows(note.level, "editor");
  const [savers] = useState(() => ({
    text: createNoteSaver(base, note, mayWrite),
    canvas: createCanvasSaver(base, note, mayWrite),
  }));
  const doc = useSharedDoc({
    place: `note:${note.id}`,
    mayWrite,
    seed: (empty) => {
      seedNote(empty, note);
    },
    onReplace: () => {
      savers.text.part();
      savers.canvas.part();
    },
  });

  useEffect(() => {
    if (!doc) {
      return undefined;
    }
    const stops = [
      shareVersions(doc, "version", savers.text),
      shareVersions(doc, "canvasVersion", savers.canvas),
    ];
    return () => {
      stops.forEach((stop) => {
        stop();
      });
      savers.text.rest();
      savers.canvas.rest();
    };
  }, [doc, savers]);

  const writer = useMemo(
    () => ({ name: user.name, color: personColor(user.id) }),
    [user.name, user.id],
  );
  return { savers, doc, writer };
}

export type SharedNote = Omit<ReturnType<typeof useSharedNote>, "doc"> & {
  doc: NonNullable<ReturnType<typeof useSharedNote>["doc"]>;
};
