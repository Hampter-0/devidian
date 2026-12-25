import type { Note } from "@devidian/shared";
import type { Doc } from "yjs";
import { seedText } from "../../components/ui/rich-text/shared-text.js";
import type { SharedDoc } from "../../lib/live/shared-doc.js";
import { EMPTY_CANVAS, seedCanvas } from "./canvas/shared-canvas.js";
import type { Saver } from "./note-saver.js";

type Part = "version" | "canvasVersion";

// The versions that were saved last, so the others know theirs isn't behind.
const versionsOf = (doc: Doc) => doc.getMap<number>("versions");

// Puts a saved note in a document people change together.
export function seedNote(doc: Doc, note: Note) {
  doc.transact(() => {
    seedText(doc, note.content);
    seedCanvas(doc, note.canvas ?? EMPTY_CANVAS);
    versionsOf(doc).set("version", note.version);
    versionsOf(doc).set("canvasVersion", note.canvasVersion);
  });
}

// Tells the others what is saved here, and hears it from them.
export function shareVersions({ doc }: SharedDoc, part: Part, saver: Saver) {
  const versions = versionsOf(doc);
  const hear = () => {
    saver.reached(versions.get(part) ?? 0);
  };
  const stop = saver.subscribe(() => {
    if (saver.getVersion() > (versions.get(part) ?? 0)) {
      versions.set(part, saver.getVersion());
    }
  });
  hear();
  versions.observe(hear);
  return () => {
    stop();
    versions.unobserve(hear);
  };
}
