import { fileSize, fileType } from "@devidian/shared";
import { Download, Trash2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { downloadLink } from "../../../lib/file-links.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { Button } from "../Button.js";
import type { Zoom } from "./use-zoom.js";
import type { ViewerFile } from "./viewer-file.js";
import { ZoomControls } from "./ZoomControls.js";

interface ViewerBarProps {
  file: ViewerFile;
  zoom: Zoom;
  onDelete?: () => void;
}

function details({ author, createdAt, size }: ViewerFile) {
  const parts = [
    author?.name,
    createdAt && timeAgo(createdAt),
    size !== undefined && fileSize(size),
  ];
  return parts.filter(Boolean).join(" · ");
}

export function ViewerBar({ file, zoom, onDelete }: ViewerBarProps) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-4">
      <div className="min-w-0 flex-1">
        <Dialog.Title className="truncate text-sm font-medium">{file.name}</Dialog.Title>
        <p className="truncate text-xs text-text-muted">{details(file)}</p>
      </div>
      {fileType(file.name).kind === "image" && <ZoomControls zoom={zoom} />}
      <div className="flex flex-1 justify-end gap-1">
        <a
          href={downloadLink(file.id)}
          download={file.name}
          aria-label="Download"
          className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-text-muted hover:bg-panel-raised hover:text-text"
        >
          <Download className="size-4" />
          <span className="hidden sm:inline">Download</span>
        </a>
        {onDelete && (
          <Button variant="ghost" size="icon" aria-label="Delete" title="Delete" onClick={onDelete}>
            <Trash2 />
          </Button>
        )}
        <Dialog.Close asChild>
          <Button variant="ghost" size="icon" aria-label="Close">
            <X />
          </Button>
        </Dialog.Close>
      </div>
    </div>
  );
}
