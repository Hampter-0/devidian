import { Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { FileTile } from "./FileTile.js";
import { UploadCards } from "../../../components/ui/files/UploadCards.js";
import { useTaskFiles } from "./use-task-files.js";

export function AttachmentsSection() {
  const { list, uploads, pick } = useTaskFiles();
  const empty = list.length + uploads.length === 0;
  return (
    <section data-part="attachments" aria-label="Attachments" className="space-y-1.5">
      <div className="flex h-8 items-center gap-2">
        <h3 className="text-sm font-medium">Attachments</h3>
        {list.length > 0 && (
          <span className="rounded bg-border px-1.5 text-xs/5 text-text-muted tabular-nums">
            {list.length}
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Add attachment"
          title="Add attachment"
          className="size-7"
          onClick={pick}
        >
          <Plus />
        </Button>
      </div>
      {!empty && (
        <ul className="flex flex-wrap gap-2">
          {list.map((file) => (
            <FileTile key={file.id} file={file} />
          ))}
          <UploadCards uploads={uploads} />
          <li className="print:hidden">
            <button
              type="button"
              aria-label="Add another attachment"
              title="Add attachment"
              onClick={pick}
              className="flex size-17 cursor-pointer items-center justify-center rounded-lg border border-dashed border-text-muted/40 text-text-muted hover:border-text-muted hover:text-text"
            >
              <Plus className="size-5" />
            </button>
          </li>
        </ul>
      )}
    </section>
  );
}
