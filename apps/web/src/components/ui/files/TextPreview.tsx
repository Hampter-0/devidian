import { useMemo } from "react";
import { decodeText } from "./sheet/csv.js";

export function TextPreview({ bytes }: { bytes: Uint8Array }) {
  const text = useMemo(() => decodeText(bytes), [bytes]);
  return (
    <pre className="m-auto max-h-full w-full max-w-4xl overflow-auto rounded-lg border border-border bg-panel p-5 font-mono text-sm whitespace-pre-wrap">
      {text}
    </pre>
  );
}
