import type { NoteEntry } from "@devidian/shared";
import { FileText } from "lucide-react";
import { useVaultContext } from "../vault-context.js";
import { TreeRow } from "./TreeRow.js";

interface NoteRowProps {
  note: NoteEntry;
  depth: number;
}

function currentPage(current: boolean) {
  if (current) {
    return "page";
  }
  return undefined;
}

export function NoteRow({ note, depth }: NoteRowProps) {
  const { openId, open } = useVaultContext();
  const { id, title, folderId } = note;
  const current = id === openId;
  return (
    <li>
      <TreeRow
        item={{ kind: "note", id, name: title, parentId: folderId }}
        depth={depth}
        current={current}
      >
        <button
          type="button"
          aria-current={currentPage(current)}
          onClick={() => void open(id)}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1.5 pl-5.5 text-left [&_svg]:size-4 [&_svg]:shrink-0"
        >
          <FileText />
          <span className="truncate">{title}</span>
        </button>
      </TreeRow>
    </li>
  );
}
