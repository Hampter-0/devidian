import { EditorContent } from "@tiptap/react";
import { useMemo } from "react";
import { useRichText } from "../../../components/ui/rich-text/use-rich-text.js";
import { EmbedTrailContext, useEmbedTrail } from "../embed-trail.js";
import { useNoteFiles } from "../use-note-files.js";
import { useVaultContext } from "../vault-context.js";
import { NoteFileViewer } from "./NoteFileViewer.js";

interface EmbeddedTextProps {
  noteId: string;
  title: string;
  text: string;
}

// The text of an embedded note, to read; links, tags and files in it work as usual.
export function EmbeddedText({ noteId, title, text }: EmbeddedTextProps) {
  const { base, vault, filter, openTitle } = useVaultContext();
  const { ids, people } = useEmbedTrail();
  const trail = useMemo(() => ({ ids: [...ids, noteId], people }), [ids, noteId, people]);
  const titles = useMemo(() => vault.notes.map((note) => note.title), [vault.notes]);
  const files = useNoteFiles(base, noteId);
  const { editor } = useRichText({
    label: `Text of ${title}`,
    placeholder: "This note is empty",
    initial: text,
    readOnly: true,
    people,
    files: files.handlers,
    notes: { titles, onOpen: (other) => void openTitle(other) },
    tags: { known: [], onOpen: filter.showTag },
  });
  return (
    <EmbedTrailContext.Provider value={trail}>
      <EditorContent editor={editor} />
      {files.viewing && <NoteFileViewer text={text} file={files.viewing} onView={files.view} />}
    </EmbedTrailContext.Provider>
  );
}
