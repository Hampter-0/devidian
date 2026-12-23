import { attachmentPath, fileType } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { FileIcon } from "./FileIcon.js";
import type { ViewerFile } from "./viewer-file.js";

interface ViewerStripProps {
  files: ViewerFile[];
  id: string;
  onPick: (id: string) => void;
}

// Every file in small, to jump to one.
export function ViewerStrip({ files, id, onPick }: ViewerStripProps) {
  return (
    <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-4">
      {files.map((file) => (
        <button
          key={file.id}
          type="button"
          aria-label={`Show ${file.name}`}
          aria-current={file.id === id || undefined}
          title={file.name}
          onClick={() => {
            onPick(file.id);
          }}
          className={cn(
            "flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-transparent bg-panel-raised opacity-60 hover:opacity-100",
            file.id === id && "border-obsidian-500 opacity-100",
          )}
        >
          {fileType(file.name).kind === "image" && (
            <img src={attachmentPath(file.id)} alt="" className="size-full object-cover" />
          )}
          {fileType(file.name).kind !== "image" && (
            <FileIcon name={file.name} className="size-7 rounded-md" />
          )}
        </button>
      ))}
    </div>
  );
}
