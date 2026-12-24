import { attachmentPath } from "@devidian/shared";
import { lazy, Suspense } from "react";
import { LoadedPreview } from "../LoadedPreview.js";
import type { ViewerFile } from "../viewer-file.js";

const PDF_MAX = 100 * 1024 * 1024;

const PdfPages = lazy(() =>
  import("./PdfPages.js").then((module) => ({ default: module.PdfPages })),
);

// Browsers on phones show nothing or only the first page of a PDF inside a page.
function showsPdfs() {
  // Older browsers don't tell.
  const { pdfViewerEnabled = true } = navigator as { pdfViewerEnabled?: boolean };
  return pdfViewerEnabled && !window.matchMedia("(pointer: coarse)").matches;
}

export function PdfPreview({ file: { id, name } }: { file: ViewerFile }) {
  if (showsPdfs()) {
    return (
      <iframe title={name} src={attachmentPath(id)} className="size-full rounded-lg bg-white" />
    );
  }
  return (
    <LoadedPreview id={id} name={name} most={PDF_MAX}>
      {(bytes) => (
        <Suspense fallback={null}>
          <PdfPages id={id} name={name} bytes={bytes} />
        </Suspense>
      )}
    </LoadedPreview>
  );
}
