import type { Canvas } from "@devidian/shared";
import { lazy, Suspense, useMemo } from "react";
import { canvasAlone } from "../canvas/shared-canvas.js";

const CanvasEditor = lazy(async () => {
  const { CanvasEditor: component } = await import("../canvas/CanvasEditor.js");
  return { default: component };
});

// The canvas of a note inside the text of another, to look at.
export function EmbeddedCanvas({ canvas, title }: { canvas: Canvas; title: string }) {
  const shown = useMemo(() => canvasAlone(canvas), [canvas]);
  return (
    <div className="h-80 overflow-hidden rounded-md">
      <Suspense fallback={<p className="text-sm text-text-muted">Loading…</p>}>
        <CanvasEditor canvas={shown} title={title} editable={false} embedded />
      </Suspense>
    </div>
  );
}
