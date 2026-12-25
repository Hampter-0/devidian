import type { OpenNote } from "@devidian/shared";
import { useSharedNote } from "../use-shared-note.js";
import { useVaultContext } from "../vault-context.js";
import { NotePane, type NotePaneProps } from "./NotePane.js";

interface OpenNotePaneProps extends Omit<NotePaneProps, "shared"> {
  note: OpenNote;
}

// A note, once it is clear what the others who have it open did to it.
export function OpenNotePane(props: OpenNotePaneProps) {
  const { base } = useVaultContext();
  const { doc, ...rest } = useSharedNote(base, props.note);
  if (!doc) {
    return <div aria-busy className="flex-1" />;
  }
  return <NotePane key={doc.doc.guid} {...props} shared={{ ...rest, doc }} />;
}
