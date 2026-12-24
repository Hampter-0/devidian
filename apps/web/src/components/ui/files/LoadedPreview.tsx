import type { ReactNode } from "react";
import { NoPreview } from "./NoPreview.js";
import { useFileContent } from "./use-file-content.js";

interface LoadedPreviewProps {
  id: string;
  name: string;
  // The most bytes that are still shown.
  most: number;
  children: (bytes: Uint8Array) => ReactNode;
}

// Gets what is in a file and shows it, or tells why it can't.
export function LoadedPreview({ id, name, most, children }: LoadedPreviewProps) {
  const content = useFileContent(id, most);
  if (content.state === "loading") {
    return <p className="m-auto text-sm text-text-muted">Loading…</p>;
  }
  if (content.state === "failed") {
    return <NoPreview id={id} name={name} reason="This file could not be opened" />;
  }
  if (content.state === "too-large") {
    return <NoPreview id={id} name={name} reason="This file is too large to show" />;
  }
  return children(content.bytes);
}
