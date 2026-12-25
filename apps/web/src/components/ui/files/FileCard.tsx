import { attachmentPath, fileType } from "@devidian/shared";
import type { ReactNode } from "react";
import { FileCaption } from "./FileCaption.js";
import { FileIcon } from "./FileIcon.js";

interface FileCardProps {
  file: { id: string; name: string };
  onOpen: () => void;
  menu?: ReactNode;
}

// A file between comments or messages: images large, with their name under them.
export function FileCard({ file, onOpen, menu }: FileCardProps) {
  const { id, name } = file;
  if (fileType(name).kind === "image") {
    return (
      <figure className="group/file mt-1.5 w-fit max-w-full">
        <button
          type="button"
          aria-label={`Open ${name}`}
          onClick={onOpen}
          className="block max-w-full cursor-zoom-in"
        >
          <img
            src={attachmentPath(id)}
            alt=""
            className="max-h-90 max-w-full rounded-lg border border-border"
          />
        </button>
        <figcaption className="mt-1 flex h-7 items-center gap-2 text-xs text-text-muted">
          <span className="truncate">{name}</span>
          <span className="shrink-0">
            <FileCaption id={id} name={name} />
          </span>
          {menu}
        </figcaption>
      </figure>
    );
  }
  return (
    <div className="group/file relative mt-1.5 flex h-17 max-w-120 items-center gap-2.5 rounded-lg border border-border px-3 hover:border-text-muted/40">
      <FileIcon name={name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{name}</span>
        <FileCaption id={id} name={name} />
      </span>
      <button
        type="button"
        aria-label={`Open ${name}`}
        onClick={onOpen}
        className="absolute inset-0 z-10 cursor-pointer rounded-lg"
      />
      {menu}
    </div>
  );
}
