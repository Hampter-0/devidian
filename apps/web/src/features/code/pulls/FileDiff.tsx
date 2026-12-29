import type { PullFile, PullThread } from "@devidian/shared";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../components/ui/Badge.js";
import { DiffTable } from "./DiffTable.js";
import type { DraftReview } from "./use-draft-review.js";

interface FileDiffProps {
  file: PullFile;
  threads: PullThread[];
  review: DraftReview;
}

// So a file that a program wrote doesn't bury the rest.
const LONG = 600;

function nameOf({ path, oldPath }: PullFile) {
  if (oldPath && oldPath !== path) {
    return `${oldPath} → ${path}`;
  }
  return path;
}

export function FileDiff({ file, threads, review }: FileDiffProps) {
  const { path, change, additions, deletions, patch } = file;
  const [open, setOpen] = useState(additions + deletions <= LONG);
  let Chevron = ChevronRight;
  if (open) {
    Chevron = ChevronDown;
  }
  return (
    <section aria-label={path} className="overflow-clip rounded-xl border border-border bg-panel">
      <button
        type="button"
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-panel-raised"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Chevron aria-hidden className="size-4 shrink-0 text-text-muted" />
        <span className="min-w-0 flex-1 font-mono text-xs break-all">{nameOf(file)}</span>
        {change !== "changed" && <Badge className="capitalize">{change}</Badge>}
        <span className="text-xs text-success">+{additions}</span>
        <span className="text-xs text-danger">-{deletions}</span>
      </button>
      {open && patch !== null && (
        <div className="border-t border-border">
          <DiffTable path={path} patch={patch} threads={threads} review={review} />
        </div>
      )}
      {open && patch === null && (
        <p className="border-t border-border px-4 py-3 text-sm text-text-muted">
          There is no text to show here.
        </p>
      )}
    </section>
  );
}
