import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { useEffect, useRef, useState } from "react";

// Sharp on a good screen, without filling the memory of a phone.
const PIXELS_MAX = 2000;

async function draw(pdf: PDFDocumentProxy, number: number, canvas: HTMLCanvasElement) {
  const page = await pdf.getPage(number);
  const { width } = page.getViewport({ scale: 1 });
  const wanted = Math.min(canvas.clientWidth * window.devicePixelRatio * 1.5, PIXELS_MAX);
  const viewport = page.getViewport({ scale: wanted / width });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  page.cleanup();
}

// Drawn when it comes near the screen, and emptied when it is far away again.
export function PdfPage({ pdf, number }: { pdf: PDFDocumentProxy; number: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [ratio, setRatio] = useState("1 / 1.414");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) {
      return;
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        setNear(entry?.isIntersecting ?? false);
      },
      { rootMargin: "100% 0px" },
    );
    watcher.observe(canvas);
    return () => {
      watcher.disconnect();
    };
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !near) {
      return;
    }
    draw(pdf, number, canvas).then(
      () => {
        setRatio(`${String(canvas.width)} / ${String(canvas.height)}`);
      },
      // The viewer closed while it was drawing.
      () => undefined,
    );
    return () => {
      canvas.width = 0;
    };
  }, [pdf, number, near]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Page ${String(number)}`}
      style={{ aspectRatio: ratio }}
      className="block w-full rounded-sm bg-white"
    />
  );
}
