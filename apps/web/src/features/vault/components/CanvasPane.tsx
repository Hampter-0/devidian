import { canvasSchema } from "@devidian/shared";
import { lazy, Suspense, useState } from "react";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import { useUploads } from "../../../components/ui/files/use-uploads.js";
import type { CanvasTalk } from "../canvas/comments/use-canvas-comments.js";
import type { SaveState, Saver } from "../note-saver.js";
import { vaultUploadUrl } from "../vault.api.js";
import { ChangedNotice } from "./ChangedNotice.js";

// Drawing takes a lot of code, which only comes along once you open a canvas.
const CanvasEditor = lazy(async () => {
  const { CanvasEditor: component } = await import("../canvas/CanvasEditor.js");
  return { default: component };
});

interface CanvasPaneProps {
  base: string;
  noteId: string;
  title: string;
  editable: boolean;
  talk: CanvasTalk;
  saver: Saver;
  saveState: SaveState;
  // Shows the canvas as it is on the server.
  onReload: () => void;
}

// The canvas of a note, next to its text or in place of it.
export function CanvasPane({
  base,
  noteId,
  title,
  editable,
  talk,
  saver,
  saveState,
  onReload,
}: CanvasPaneProps) {
  const { uploads, add } = useUploads(noteId, (name) => vaultUploadUrl(base, name));
  const [canvas] = useState(() => canvasSchema.parse(JSON.parse(saver.getText())));
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {saveState === "changed" && (
        <div className="px-3 pt-3">
          <ChangedNotice
            what="canvas"
            onShowTheirs={() => {
              saver.discard();
              onReload();
            }}
            onKeepMine={() => void saver.keepMine()}
          />
        </div>
      )}
      {uploads.length > 0 && (
        <ul aria-label="Uploads" className="flex flex-wrap gap-2 px-3 pt-3">
          <UploadCards uploads={uploads} />
        </ul>
      )}
      <div className="min-h-0 flex-1">
        <Suspense fallback={<p className="p-6 text-sm text-text-muted">Loading…</p>}>
          <CanvasEditor
            canvas={canvas}
            title={title}
            editable={editable}
            talk={talk}
            onChange={saver.change}
            onUpload={add}
          />
        </Suspense>
      </div>
    </div>
  );
}
