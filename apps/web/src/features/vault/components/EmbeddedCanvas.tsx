import type { Canvas } from "@devidian/shared";
import { lazy, Suspense } from "react";

const CanvasEditor = lazy(async () => {
  const { CanvasEditor: component } = await import("../canvas/CanvasEditor.js");
  return { default: component };
});

const ignore = () => undefined;

// The canvas of a note inside the text of another, to look at.
export function EmbeddedCanvas({ canvas, title }: { canvas: Canvas; title: string }) {
  return (
    <div className="h-80 overflow-hidden rounded-md">
      <Suspense fallback={<p className="text-sm text-text-muted">Loading…</p>}>
        <CanvasEditor canvas={canvas} title={title} editable={false} embedded onChange={ignore} />
      </Suspense>
    </div>
  );
}
