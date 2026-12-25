import { lazy, Suspense, type ReactNode } from "react";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import { useUploads } from "../../../components/ui/files/use-uploads.js";
import type { CanvasTalk } from "../canvas/comments/use-canvas-comments.js";
import type { SharedCanvas } from "../canvas/shared-canvas.js";
import { vaultUploadUrl } from "../vault.api.js";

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
  canvas: SharedCanvas;
  // Asks which one to keep, when it was changed somewhere else.
  notice: ReactNode;
}

// The canvas of a note, next to its text or in place of it.
export function CanvasPane({
  base,
  noteId,
  title,
  editable,
  talk,
  canvas,
  notice,
}: CanvasPaneProps) {
  const { uploads, add } = useUploads(noteId, (name) => vaultUploadUrl(base, name));
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {notice}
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
            place={`note:${noteId}`}
            onUpload={add}
          />
        </Suspense>
      </div>
    </div>
  );
}
