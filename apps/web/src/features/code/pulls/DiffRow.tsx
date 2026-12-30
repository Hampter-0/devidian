import type { PatchLine, PatchSide } from "@devidian/shared";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";

const COLORS = {
  added: "bg-success/10",
  removed: "bg-danger/10",
  same: "",
  gap: "bg-panel-raised text-text-muted",
};
const SIGNS = { added: "+", removed: "-", same: " ", gap: "" };

interface DiffRowProps {
  line: PatchLine;
  onComment: (side: PatchSide, line: number) => void;
  // What is said about this line.
  children?: ReactNode;
}

const GUTTER = "w-10 px-2 text-right align-top text-text-muted select-none";

// Where a comment on this line goes: a line that is gone only has its old number.
export function anchorOf({ oldLine, newLine }: PatchLine) {
  if (newLine !== null) {
    return { side: "new" as const, line: newLine };
  }
  if (oldLine !== null) {
    return { side: "old" as const, line: oldLine };
  }
  return undefined;
}

export function DiffRow({ line, onComment, children }: DiffRowProps) {
  const anchor = anchorOf(line);
  return (
    <>
      <tr className={cn("group/line", COLORS[line.kind])}>
        <td className={GUTTER}>{line.oldLine}</td>
        <td className={GUTTER}>{line.newLine}</td>
        <td className="relative w-6 pl-2 text-left pointer-coarse:w-12 align-top text-text-muted">
          <span aria-hidden>{SIGNS[line.kind]}</span>
          {anchor && (
            <button
              type="button"
              aria-label={`Comment on ${anchor.side} line ${anchor.line.toString()}`}
              className="absolute top-0 right-0.5 flex w-5 h-5 cursor-pointer items-center justify-center rounded bg-obsidian-500 text-on-accent opacity-0 group-hover/line:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-50"
              onClick={() => {
                onComment(anchor.side, anchor.line);
              }}
            >
              <Plus aria-hidden className="size-3.5" />
            </button>
          )}
        </td>
        <td className="pr-4 break-all whitespace-pre-wrap">{line.text}</td>
      </tr>
      {children && (
        <tr>
          <td colSpan={4} className="space-y-2 border-y border-border bg-bg p-3">
            {children}
          </td>
        </tr>
      )}
    </>
  );
}
