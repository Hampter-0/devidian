import { attachmentPath, fileType } from "@devidian/shared";
import { lazy, Suspense } from "react";
import { cn } from "../../../lib/cn.js";
import { LoadedPreview } from "./LoadedPreview.js";
import { NoPreview } from "./NoPreview.js";
import { PdfPreview } from "./pdf/PdfPreview.js";
import { TextPreview } from "./TextPreview.js";
import type { Zoom } from "./use-zoom.js";
import type { ViewerFile } from "./viewer-file.js";

// More text than this would make the page slow.
const TEXT_MAX = 1024 * 1024;
const SHEET_MAX = 20 * 1024 * 1024;

const SheetPreview = lazy(() =>
  import("./sheet/SheetPreview.js").then((module) => ({ default: module.SheetPreview })),
);
const MarkdownPreview = lazy(() =>
  import("./MarkdownPreview.js").then((module) => ({ default: module.MarkdownPreview })),
);

export function FilePreview({ file, zoom }: { file: ViewerFile; zoom: Zoom }) {
  const { id, name } = file;
  const src = attachmentPath(id);
  const { kind } = fileType(name);
  if (kind === "image") {
    return (
      <img
        src={src}
        alt={name}
        style={{ width: zoom.width }}
        className={cn("m-auto", zoom.fits && "max-h-full max-w-full", !zoom.fits && "max-w-none")}
        onLoad={(event) => {
          zoom.measure(event.currentTarget);
        }}
      />
    );
  }
  if (kind === "pdf") {
    return <PdfPreview file={file} />;
  }
  if (kind === "video") {
    return (
      <video
        controls
        src={src}
        aria-label={name}
        className="m-auto max-h-full max-w-full rounded-lg"
      />
    );
  }
  if (kind === "audio") {
    return <audio controls src={src} aria-label={name} className="m-auto w-full max-w-lg" />;
  }
  if (kind === "text") {
    return (
      <LoadedPreview id={id} name={name} most={TEXT_MAX}>
        {(bytes) => <TextPreview bytes={bytes} />}
      </LoadedPreview>
    );
  }
  if (kind === "markdown") {
    return (
      <LoadedPreview id={id} name={name} most={TEXT_MAX}>
        {(bytes) => (
          <Suspense fallback={null}>
            <MarkdownPreview bytes={bytes} />
          </Suspense>
        )}
      </LoadedPreview>
    );
  }
  if (kind === "sheet") {
    return (
      <LoadedPreview id={id} name={name} most={SHEET_MAX}>
        {(bytes) => (
          <Suspense fallback={null}>
            <SheetPreview id={id} name={name} bytes={bytes} />
          </Suspense>
        )}
      </LoadedPreview>
    );
  }
  return <NoPreview id={id} name={name} />;
}
