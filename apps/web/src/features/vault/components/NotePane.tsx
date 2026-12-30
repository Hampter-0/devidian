import {
  allows,
  canvasSchema,
  pollEmbed,
  pollInEmbed,
  propertyTags,
  type OpenNote,
  type Person,
} from "@devidian/shared";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import { useFileDrop } from "../../../components/ui/files/use-file-drop.js";
import { EmbeddedPoll } from "../../../components/ui/polls/EmbeddedPoll.js";
import { inputOf } from "../../../components/ui/polls/poll-draft.js";
import { PollDialog } from "../../../components/ui/polls/PollDialog.js";
import { createNotePoll } from "../../../components/ui/polls/polls.api.js";
import { EmbedContext, type EmbedProps } from "../../../components/ui/rich-text/embed-context.js";
import { RichTextField } from "../../../components/ui/rich-text/RichTextField.js";
import { useRichText } from "../../../components/ui/rich-text/use-rich-text.js";
import { Visitors } from "../../../components/ui/Visitors.js";
import { cn } from "../../../lib/cn.js";
import { useMedia } from "../../../lib/use-media.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { allTags } from "../tag-tree.js";
import { isDay } from "../daily-notes.js";
import { EmbedTrailContext } from "../embed-trail.js";
import { useCanvasSaver } from "../use-canvas-saver.js";
import { useFreshTags } from "../use-fresh-tags.js";
import { useInsertTemplate } from "../use-insert-template.js";
import { useLinkedDrawing } from "../use-linked-drawing.js";
import { useNoteComments } from "../use-note-comments.js";
import { useNoteFiles } from "../use-note-files.js";
import { useNoteProperties } from "../use-note-properties.js";
import { useNoteSaver } from "../use-note-saver.js";
import { useNoteView } from "../use-note-view.js";
import { useOutsideChanges } from "../use-outside-changes.js";
import type { SharedNote } from "../use-shared-note.js";
import { useWatchedView } from "../use-watched-view.js";
import { useViewKeys } from "../use-view-keys.js";
import { useVaultContext } from "../vault-context.js";
import type { SaveState } from "../note-saver.js";
import { updateNote } from "../vault.api.js";
import { CanvasPane } from "./CanvasPane.js";
import { ChangedNotice } from "./ChangedNotice.js";
import { DayBar } from "./DayBar.js";
import { EmbeddedNote } from "./EmbeddedNote.js";
import { HistoryDialog } from "./HistoryDialog.js";
import { NoteBacklinks } from "./NoteBacklinks.js";
import { NoteComments } from "./NoteComments.js";
import { NoteFileViewer } from "./NoteFileViewer.js";
import { NoteHeader } from "./NoteHeader.js";
import { NoteProperties } from "./NoteProperties.js";
import { NoteTitle } from "./NoteTitle.js";

const app = getRouteApi("/_app");

export interface NotePaneProps {
  note: OpenNote;
  people: Person[];
  className?: string;
  // The note as everyone who has it open changes it.
  shared: SharedNote;
  onClose: () => void;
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

// The text and the canvas are saved apart; the one that needs you comes first.
function worstOf(one: SaveState, other: SaveState): SaveState {
  const order: SaveState[] = ["failed", "changed", "unsaved", "saved"];
  return order.find((state) => state === one || state === other) ?? "saved";
}

function renderEmbed(props: EmbedProps) {
  const pollId = pollInEmbed(props.title);
  if (pollId) {
    return <EmbeddedPoll key={pollId} id={pollId} onRemove={props.onRemove} />;
  }
  return <EmbeddedNote {...props} />;
}

export function NotePane({ note, people, className, shared, onClose }: NotePaneProps) {
  const router = useRouter();
  const { text: saver, canvas: drawingSaver } = shared.savers;
  const { base, vault, fresh, filter, open, openTitle } = useVaultContext();
  const titles = useMemo(
    () => vault.notes.filter(({ id }) => id !== note.id).map(({ title }) => title),
    [vault.notes, note.id],
  );
  const { properties, save: saveProperties } = useNoteProperties(base, note);
  const known = useMemo(
    () => [...allTags(vault.notes.filter(({ id }) => id !== note.id)), ...propertyTags(properties)],
    [vault.notes, note.id, properties],
  );
  const editable = allows(note.level, "editor");
  const files = useNoteFiles(base, note.id);
  const [asking, setAsking] = useState(false);
  const state = useRichText({
    label: "Note",
    placeholder: "Write something, or type [[ to link to another note",
    initial: note.content,
    readOnly: !editable,
    people,
    files: files.handlers,
    notes: { titles, vaultId: vault.id, onOpen: (title) => void openTitle(title) },
    onAskPoll: () => {
      setAsking(true);
    },
    tags: { known, onOpen: filter.showTag },
    shared: {
      doc: shared.doc,
      writer: shared.writer,
      onText: (text, mine) => {
        if (mine) {
          saver.change(text);
          return;
        }
        saver.follow(text);
      },
    },
  });
  const { state: saveState, edited } = useNoteSaver(saver, files.uploading);
  const drawing = useCanvasSaver(drawingSaver, shared.doc);
  const bringIn = useOutsideChanges({ base, note, shared, text: state, canvas: drawing.canvas });
  const [leftover, setLeftover] = useState(() => ({
    text: saver.takeLeftover(),
    canvas: drawingSaver.takeLeftover(),
  }));
  const wide = useMedia("(min-width: 64rem)");
  const chosen = useNoteView(note);
  let { view } = chosen;
  if (view === "both" && !wide) {
    view = "note";
  }
  const comments = useNoteComments(base, note.id);
  const { setView } = chosen;
  const showDrawing = useCallback(() => void setView("canvas"), [setView]);
  useLinkedDrawing(comments, view !== "note", showDrawing);
  const { user: me } = app.useRouteContext();
  const talk = { state: comments, people, me, mayWrite: allows(note.level, "commenter") };
  useViewKeys(wide, chosen.setView);
  useWatchedView(note.id, view, (next) => void setView(next));
  useFreshTags({ noteId: note.id, text: state.text, properties, saved: saveState === "saved" });
  const insertTemplate = useInsertTemplate({
    base,
    note,
    text: state,
    properties,
    onProperties: saveProperties,
  });
  const trail = useMemo(() => ({ ids: [note.id], people }), [note.id, people]);
  const drop = useFileDrop(state.addFiles);
  let dropProps = {};
  if (editable) {
    dropProps = { ...drop.handlers, "data-takes-files": true };
  }
  const item = { kind: "note" as const, id: note.id, name: note.title, parentId: note.folderId };

  const [showingHistory, setShowingHistory] = useState(false);
  // Shows both as they are on the server, so what is typed or drawn here goes there first.
  async function reload() {
    await Promise.all([saver.flush(), drawingSaver.flush()]);
    await bringIn();
  }

  function showTheirs() {
    setLeftover((before) => ({ ...before, text: undefined }));
    if (saveState === "changed") {
      void bringIn();
    }
  }

  function keepMine() {
    if (leftover.text !== undefined) {
      state.replace(leftover.text);
      setLeftover((before) => ({ ...before, text: undefined }));
      return;
    }
    void saver.keepMine();
  }

  function showTheirDrawing() {
    setLeftover((before) => ({ ...before, canvas: undefined }));
    if (drawing.state === "changed") {
      void bringIn();
    }
  }

  function keepMyDrawing() {
    if (leftover.canvas !== undefined) {
      drawing.canvas.replace(canvasSchema.parse(JSON.parse(leftover.canvas)));
      setLeftover((before) => ({ ...before, canvas: undefined }));
      return;
    }
    void drawingSaver.keepMine();
  }

  async function rename(title: string) {
    await saver.flush();
    const renamed = await updateNote(base, note.id, { title });
    // A note that links to itself got new text along with its name.
    if (renamed.version !== saver.getVersion() && !saver.isDirty()) {
      await reload();
      return;
    }
    await router.invalidate();
  }

  function titleOf(className?: string) {
    if (!editable) {
      return (
        <h2 className={cn("truncate text-2xl font-semibold tracking-tight", className)}>
          {note.title}
        </h2>
      );
    }
    return (
      <NoteTitle
        title={note.title}
        autoFocus={fresh === note.id}
        className={className}
        onRename={rename}
        onDone={() => {
          if (view !== "canvas") {
            state.editor.commands.focus("start");
            return;
          }
          (document.activeElement as HTMLElement | null)?.blur();
        }}
      />
    );
  }

  return (
    <article
      aria-label={note.title}
      className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}
    >
      <NoteHeader
        visitors={<Visitors place={`note:${note.id}`} />}
        item={item}
        title={titleOf("px-1 text-sm")}
        level={note.level}
        text={state}
        saveState={worstOf(saveState, drawing.state)}
        view={view}
        wide={wide}
        onView={(next) => void chosen.setView(next)}
        onHistory={() => {
          setShowingHistory(true);
        }}
        onRetry={() => {
          void saver.flush();
          void drawingSaver.flush();
        }}
        onInsert={(id) => void insertTemplate(id)}
        onClose={onClose}
      />
      <div className="flex min-h-0 flex-1">
        <div
          {...dropProps}
          className={cn(
            "min-h-0 min-w-0 flex-1 overflow-y-auto",
            view === "canvas" && "hidden",
            view === "both" && "border-r border-border",
            drop.over && "bg-obsidian-500/5 outline-2 -outline-offset-2 outline-obsidian-500",
          )}
        >
          <div className="mx-auto max-w-3xl px-6 py-8">
            {(saveState === "changed" || leftover.text !== undefined) && (
              <ChangedNotice onShowTheirs={showTheirs} onKeepMine={keepMine} />
            )}
            {view !== "canvas" && titleOf()}
            {vault.full && isDay(note.title) && <DayBar day={note.title} />}
            <p className="pt-1 pb-4 text-xs text-text-muted">{changedBy(note, edited)}</p>
            <NoteProperties properties={properties} editable={editable} onSave={saveProperties} />
            <EmbedContext.Provider value={renderEmbed}>
              <EmbedTrailContext.Provider value={trail}>
                <RichTextField
                  state={state}
                  people={people}
                  className={cn(
                    "[&_.rich-text]:text-base/7",
                    editable && "[&>div>.rich-text]:min-h-[45vh]",
                  )}
                />
              </EmbedTrailContext.Provider>
            </EmbedContext.Provider>
            {files.uploads.length > 0 && (
              <ul aria-label="Uploads" className="flex flex-wrap gap-2 pt-3">
                <UploadCards uploads={files.uploads} />
              </ul>
            )}
            <NoteBacklinks backlinks={note.backlinks} onOpen={(id) => void open(id)} />
            <NoteComments state={comments} level={note.level} people={people} />
          </div>
        </div>
        {view !== "note" && (
          <CanvasPane
            base={base}
            noteId={note.id}
            title={note.title}
            editable={editable}
            talk={talk}
            canvas={drawing.canvas}
            notice={
              (drawing.state === "changed" || leftover.canvas !== undefined) && (
                <div className="px-3 pt-3">
                  <ChangedNotice
                    what="canvas"
                    onShowTheirs={showTheirDrawing}
                    onKeepMine={keepMyDrawing}
                  />
                </div>
              )
            }
          />
        )}
      </div>
      {showingHistory && (
        <EmbedContext.Provider value={renderEmbed}>
          <EmbedTrailContext.Provider value={trail}>
            <HistoryDialog
              note={note}
              onClose={() => {
                setShowingHistory(false);
              }}
              onBeforeRestore={async () => {
                await Promise.all([saver.flush(), drawingSaver.flush()]);
              }}
              onRestored={bringIn}
            />
          </EmbedTrailContext.Provider>
        </EmbedContext.Provider>
      )}
      {asking && (
        <PollDialog
          onClose={() => {
            setAsking(false);
          }}
          onSave={async (draft) => {
            const { id } = await createNotePoll(note.id, inputOf(draft));
            const embed = { type: "noteEmbed", attrs: { title: pollEmbed(id) } };
            state.editor.chain().focus().insertContent(embed).run();
          }}
        />
      )}
      {files.viewing && (
        <NoteFileViewer text={state.text} file={files.viewing} onView={files.view} />
      )}
    </article>
  );
}
