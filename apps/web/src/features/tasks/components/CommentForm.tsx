import { COMMENT_MAX, type Person } from "@devidian/shared";
import { ArrowUp, AtSign, Paperclip, Smile } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { FormatBar } from "../../../components/ui/rich-text/FormatBar.js";
import { FormatButton } from "../../../components/ui/rich-text/FormatButton.js";
import { RichTextField } from "../../../components/ui/rich-text/RichTextField.js";
import { useFocusInside } from "../../../components/ui/rich-text/use-focus-inside.js";
import { useRichText } from "../../../components/ui/rich-text/use-rich-text.js";
import { DraftFileCards } from "../../../components/ui/files/DraftFileCards.js";
import { useDraftFiles } from "../../../components/ui/files/use-draft-files.js";
import { deleteAttachment, uploadUrl } from "../files/files.api.js";
import { useFileDrop } from "../../../components/ui/files/use-file-drop.js";
import { useTaskFiles } from "../files/use-task-files.js";
import { useTaskUploads } from "../files/use-task-uploads.js";
import type { WrittenComment } from "../use-stories.js";
import { cn } from "../../../lib/cn.js";

interface CommentFormProps {
  label?: string;
  initial?: string;
  people: Person[];
  // Resolves with whether it was saved.
  onSave: (comment: WrittenComment) => Promise<boolean>;
  onDone?: () => void;
  // An existing comment gets Cancel and Save instead of the arrow.
  editing?: boolean;
  // Files it already has, so its text can be empty.
  hasFiles?: boolean;
  // Down to one line while someone writes the description above it.
  shrinks?: boolean;
}

export function CommentForm(props: CommentFormProps) {
  const {
    label = "Comment",
    initial = "",
    people,
    onSave,
    onDone,
    editing = false,
    hasFiles = false,
    shrinks = false,
  } = props;
  const { taskId, open } = useTaskFiles();
  const drafts = useDraftFiles({
    ownerId: taskId,
    urlFor: (name) => uploadUrl(taskId, name, "draft"),
    remove: deleteAttachment,
  });
  const images = useTaskUploads(taskId, "inline");
  const state = useRichText({
    label,
    placeholder: "Add a comment or mention a teammate with @",
    initial,
    people,
    autoFocus: onDone !== undefined,
    files: {
      onImages: (files, place) => {
        images.add(files, place);
      },
      onFiles: drafts.add,
      onOpenFile: open,
    },
  });
  const { editor, text, setPanel, pickFor } = state;
  // Dropped next to the text, an image goes along as a file.
  const drop = useFileDrop(drafts.add);
  const focus = useFocusInside();
  const [busy, setBusy] = useState(false);
  const uploading = [...drafts.uploads, ...images.uploads].some(({ error }) => !error);
  const empty = text.trim() === "" && drafts.files.length === 0 && !hasFiles;
  const blocked = busy || uploading || empty || text.length > COMMENT_MAX;

  async function save() {
    if (blocked) {
      return;
    }
    setBusy(true);
    const saved = await onSave({
      text: text.trim(),
      attachmentIds: drafts.files.map(({ id }) => id),
    });
    setBusy(false);
    if (saved) {
      editor.commands.clearContent(true);
      drafts.clear();
      onDone?.();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();
      void save();
    }
    if (event.key === "Escape" && onDone) {
      event.stopPropagation();
      onDone();
    }
  }

  return (
    <form
      {...focus.handlers}
      {...drop.handlers}
      data-takes-files
      className={cn(
        "min-w-0 flex-1 cursor-text rounded-xl border border-text-muted/30 bg-panel transition-colors focus-within:border-text-muted hover:border-text-muted/60 focus-within:hover:border-text-muted",
        drop.over && "border-obsidian-500 hover:border-obsidian-500",
      )}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          editor.commands.focus();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {focus.inside && (
        <div className="cursor-default px-3 pt-2.5">
          <FormatBar state={state} />
        </div>
      )}
      <div onKeyDownCapture={handleKeyDown}>
        <RichTextField
          state={state}
          people={people}
          className={cn(
            "max-h-60 overflow-y-auto [&_.rich-text]:min-h-14 [&_.rich-text]:px-4 [&_.rich-text]:pt-3 [&_.rich-text]:pb-2",
            shrinks &&
              "group-has-data-writing/details:[&_.rich-text]:min-h-0 group-has-data-writing/details:[&_.rich-text]:py-2",
          )}
        />
      </div>
      <DraftFileCards drafts={drafts} images={images.uploads} />
      <div
        className={cn(
          "flex h-13 items-center gap-1 px-3",
          shrinks && "group-has-data-writing/details:hidden",
        )}
      >
        <FormatButton
          label="Add files"
          onClick={() => {
            pickFor(false);
          }}
        >
          <Paperclip />
        </FormatButton>
        <FormatButton
          label="Add emoji"
          onClick={() => {
            setPanel("emoji");
          }}
        >
          <Smile />
        </FormatButton>
        <FormatButton
          label="Mention someone"
          onClick={() => editor.chain().focus().insertContent("@").run()}
        >
          <AtSign />
        </FormatButton>
        <span className="ml-auto" />
        {text.length > COMMENT_MAX && <span className="text-xs text-danger">Too long</span>}
        {editing && (
          <>
            <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" size="sm" className="h-7 text-xs" disabled={blocked}>
              Save
            </Button>
          </>
        )}
        {!editing && (
          <button
            type="submit"
            aria-label={label}
            title={label}
            disabled={blocked}
            className={cn(
              "flex size-7 items-center justify-center rounded-lg border border-border text-text-muted/60",
              !blocked && "cursor-pointer border-obsidian-500 bg-obsidian-500 text-on-accent",
            )}
          >
            <ArrowUp className="size-4" />
          </button>
        )}
      </div>
    </form>
  );
}
