import type { Note } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { showProblem, showToast } from "../../../components/ui/toasts.js";
import { cn } from "../../../lib/cn.js";
import { hasDrawing } from "../note-view.js";
import { useVersions } from "../use-versions.js";
import { useVaultContext } from "../vault-context.js";
import { restoreVersion } from "../versions.api.js";
import { EmbeddedCanvas } from "./EmbeddedCanvas.js";
import { EmbeddedText } from "./EmbeddedText.js";

interface HistoryDialogProps {
  note: Note;
  onClose: () => void;
  // Saves what is on the screen, so it becomes a version as well.
  onBeforeRestore: () => Promise<void>;
  onRestored: () => Promise<void>;
}

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function HistoryDialog(props: HistoryDialogProps) {
  const { note, onClose, onBeforeRestore, onRestored } = props;
  const { base } = useVaultContext();
  const { versions, chosen, choose, shown, failed } = useVersions(base, note.id);
  const [pending, setPending] = useState(false);

  async function restore(id: string) {
    setPending(true);
    try {
      await onBeforeRestore();
      await restoreVersion(base, note.id, id);
      onClose();
      await onRestored();
      showToast("Version restored");
    } catch {
      showProblem("Could not restore this version");
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title={`History of ${note.title}`}
      description="Older versions of the text and the canvas. Restoring one keeps how it is now as a version too."
      onOpenChange={onClose}
      className="max-w-4xl"
      footer={
        <Button
          disabled={!shown || pending}
          onClick={() => {
            if (shown) {
              void restore(shown.id);
            }
          }}
        >
          Restore this version
        </Button>
      }
    >
      {failed && <Alert>Could not load the history. Try again.</Alert>}
      {versions?.length === 0 && (
        <p className="text-sm text-text-muted">
          There are no older versions yet. One is kept when someone else goes on with this note, and
          every ten minutes while you work on it.
        </p>
      )}
      {versions && versions.length > 0 && (
        <div className="flex min-h-0 flex-col gap-4 md:h-[55vh] md:flex-row">
          <ul
            aria-label="Versions"
            className="max-h-40 shrink-0 space-y-0.5 overflow-y-auto md:max-h-none md:w-60"
          >
            {versions.map(({ id, savedAt, author }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === chosen}
                  onClick={() => {
                    choose(id);
                  }}
                  className={cn(
                    "w-full cursor-pointer rounded-md px-3 py-2 text-left text-sm hover:bg-panel-raised",
                    id === chosen && "bg-panel-raised",
                  )}
                >
                  <time dateTime={savedAt} className="block">
                    {when.format(new Date(savedAt))}
                  </time>
                  <span className="text-xs text-text-muted">{author?.name ?? "Someone"}</span>
                </button>
              </li>
            ))}
          </ul>
          <div
            role="region"
            aria-label="This version"
            className="min-h-60 min-w-0 flex-1 space-y-4 overflow-y-auto rounded-lg border border-border bg-bg p-4"
          >
            {!shown && !failed && <p className="text-sm text-text-muted">Loading…</p>}
            {shown?.canvas && hasDrawing(shown) && (
              <EmbeddedCanvas key={shown.id} canvas={shown.canvas} title={note.title} />
            )}
            {shown && shown.content.trim() !== "" && (
              <EmbeddedText
                key={`${shown.id}-text`}
                noteId={note.id}
                title={note.title}
                text={shown.content}
              />
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
