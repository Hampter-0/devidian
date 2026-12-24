import { downloadLink } from "../../../lib/file-links.js";
import { FileIcon } from "./FileIcon.js";

interface NoPreviewProps {
  id: string;
  name: string;
  reason?: string;
}

export function NoPreview({ id, name, reason = "This file has no preview" }: NoPreviewProps) {
  return (
    <div className="m-auto flex max-w-sm flex-col items-center gap-3 text-center">
      <FileIcon name={name} className="size-14 rounded-2xl [&_svg]:size-7" />
      <p className="text-lg font-medium">{reason}</p>
      <p className="text-sm break-all text-text-muted">{name}</p>
      <a
        href={downloadLink(id)}
        download={name}
        className="mt-2 rounded-lg border border-border bg-panel-raised px-3 py-1.5 text-sm font-medium hover:bg-border/70"
      >
        Download file
      </a>
    </div>
  );
}
