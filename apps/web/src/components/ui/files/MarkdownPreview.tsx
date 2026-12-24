import { useMemo } from "react";
import { RichText } from "../rich-text/RichText.js";
import { decodeText } from "./sheet/csv.js";

// Settings some programs keep at the top of a note.
const FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;

export function MarkdownPreview({ bytes }: { bytes: Uint8Array }) {
  const text = useMemo(() => decodeText(bytes).replace(FRONT_MATTER, ""), [bytes]);
  return (
    <div className="m-auto max-h-full w-full max-w-3xl overflow-auto rounded-lg border border-border bg-panel p-6 [&_.rich-text]:text-base/7">
      <RichText text={text} />
    </div>
  );
}
