import { fileSize, fileType } from "@devidian/shared";
import { X } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { FileIcon } from "../../../components/ui/files/FileIcon.js";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import type { DraftFiles } from "./use-draft-files.js";
import type { Upload } from "../../../components/ui/files/use-uploads.js";

interface DraftFileCardsProps {
  drafts: DraftFiles;
  // Images on their way into the text.
  images: Upload[];
}

// What goes along with the comment, under its text.
export function DraftFileCards({ drafts, images }: DraftFileCardsProps) {
  const { files, uploads, remove } = drafts;
  if (files.length + uploads.length + images.length === 0) {
    return null;
  }
  return (
    <ul
      aria-label="Files to send"
      className="flex max-h-40 flex-wrap gap-2 overflow-y-auto px-3 py-1"
    >
      {files.map(({ id, name, size }) => (
        <li
          key={id}
          className="flex h-17 w-59 max-w-full items-center gap-2.5 rounded-lg border border-border px-3"
        >
          <FileIcon name={name} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm">{name}</span>
            <span className="block truncate text-xs text-text-muted">
              {fileType(name).label} · {fileSize(size)}
            </span>
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${name}`}
            className="-mr-1.5 size-7"
            onClick={() => {
              remove(id);
            }}
          >
            <X />
          </Button>
        </li>
      ))}
      <UploadCards uploads={[...uploads, ...images]} />
    </ul>
  );
}
