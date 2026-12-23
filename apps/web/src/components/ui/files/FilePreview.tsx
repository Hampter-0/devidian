import { attachmentPath, fileType } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { NoPreview } from "./NoPreview.js";
import { TextPreview } from "./TextPreview.js";
import type { Zoom } from "./use-zoom.js";
import type { ViewerFile } from "./viewer-file.js";

// More text than this would make the page slow.
const TEXT_MAX = 1024 * 1024;

export function FilePreview({ file, zoom }: { file: ViewerFile; zoom: Zoom }) {
  const { id, name, size = 0 } = file;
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
    return <iframe title={name} src={src} className="size-full rounded-lg bg-white" />;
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
  if (kind === "text" && size <= TEXT_MAX) {
    return <TextPreview id={id} name={name} />;
  }
  return <NoPreview id={id} name={name} />;
}
