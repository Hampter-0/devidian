import type { OpenNote, Person } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { ArrowLeft, MoreHorizontal } from "lucide-react";
import { useMemo } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import { useFileDrop } from "../../../components/ui/files/use-file-drop.js";
import { FormatBar } from "../../../components/ui/rich-text/FormatBar.js";
import { RichTextField } from "../../../components/ui/rich-text/RichTextField.js";
import { useRichText } from "../../../components/ui/rich-text/use-rich-text.js";
import { cn } from "../../../lib/cn.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { itemMenu } from "../item-menu.js";
import { useNoteFiles } from "../use-note-files.js";
import { useNoteSaver } from "../use-note-saver.js";
import { useVaultContext } from "../vault-context.js";
import { updateNote } from "../vault.api.js";
import { ChangedNotice } from "./ChangedNotice.js";
import { NoteFileViewer } from "./NoteFileViewer.js";
import { NoteMatches } from "./NoteMatches.js";
import { NoteTitle } from "./NoteTitle.js";
import { SaveStatus } from "./SaveStatus.js";

interface NotePaneProps {
  note: OpenNote;
  people: Person[];
  onClose: () => void;
  // Shows the note as it is on the server.
  onReload: () => Promise<void>;
}

function changedBy({ updatedAt, updatedBy }: OpenNote, edited: boolean) {
  if (edited) {
    return "Changed just now by you";
  }
  const when = timeAgo(updatedAt);
  if (!updatedBy) {
    return `Changed ${when.toLowerCase()}`;
  }
  return `Changed ${when.toLowerCase()} by ${updatedBy.name}`;
}

export function NotePane({ note, people, onClose, onReload }: NotePaneProps) {
  const context = useVaultContext();
  const router = useRouter();
  const { base, vault, fresh, open, openTitle } = context;
  const titles = useMemo(
    () => vault.notes.filter(({ id }) => id !== note.id).map(({ title }) => title),
    [vault.notes, note.id],
  );
  const files = useNoteFiles(base, note.id);
  const state = useRichText({
    label: "Note",
    placeholder: "Write something, or type [[ to link to another note",
    initial: note.content,
    people,
    files: files.handlers,
    notes: { titles, onOpen: (title) => void openTitle(title) },
  });
  const { saver, state: saveState, edited } = useNoteSaver(base, note, state.text, files.uploading);
  const drop = useFileDrop(state.addFiles);
  const item = { kind: "note" as const, id: note.id, name: note.title, parentId: note.folderId };

  async function rename(title: string) {
    await saver.flush();
    const renamed = await updateNote(base, note.id, { title });
    // A note that links to itself got new text along with its name.
    if (renamed.version !== saver.getVersion() && !saver.isDirty()) {
      await onReload();
      return;
    }
    await router.invalidate();
  }

  return (
    <article aria-label={note.title} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex min-h-12 items-center gap-1 border-b border-border px-3 py-1.5">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to the notes"
          className="size-8 md:hidden"
          onClick={onClose}
        >
          <ArrowLeft />
        </Button>
        <FormatBar state={state} long />
        <div className="ml-auto flex shrink-0 items-center gap-1 pl-2">
          <SaveStatus state={saveState} onRetry={() => void saver.flush()} />
          <DropdownMenu
            align="end"
            items={itemMenu(context, item)}
            trigger={
              <Button variant="ghost" size="icon" className="size-8" aria-label="Note actions">
                <MoreHorizontal />
              </Button>
            }
          />
        </div>
      </div>
      <div
        {...drop.handlers}
        data-takes-files
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          drop.over && "bg-obsidian-500/5 outline-2 -outline-offset-2 outline-obsidian-500",
        )}
      >
        <div className="mx-auto max-w-3xl px-6 py-8">
          {saveState === "changed" && (
            <ChangedNotice
              onShowTheirs={() => {
                saver.discard();
                void onReload();
              }}
              onKeepMine={() => void saver.keepMine()}
            />
          )}
          <NoteTitle
            title={note.title}
            autoFocus={fresh === note.id}
            onRename={rename}
            onDone={() => state.editor.commands.focus("start")}
          />
          <p className="pt-1 pb-5 text-xs text-text-muted">{changedBy(note, edited)}</p>
          <RichTextField
            state={state}
            people={people}
            className="[&_.rich-text]:min-h-[45vh] [&_.rich-text]:text-base/7"
          />
          {files.uploads.length > 0 && (
            <ul aria-label="Uploads" className="flex flex-wrap gap-2 pt-3">
              <UploadCards uploads={files.uploads} />
            </ul>
          )}
          <section aria-label="Backlinks" className="mt-10 border-t border-border pt-5">
            <h2 className="pb-2 text-sm font-medium">Linked from</h2>
            {note.backlinks.length === 0 && (
              <p className="text-sm text-text-muted">No other notes link to this one.</p>
            )}
            <div className="-mx-2">
              <NoteMatches
                label="Notes that link here"
                matches={note.backlinks}
                onOpen={(id) => void open(id)}
              />
            </div>
          </section>
        </div>
      </div>
      {files.viewing && (
        <NoteFileViewer text={state.text} file={files.viewing} onView={files.view} />
      )}
    </article>
  );
}
