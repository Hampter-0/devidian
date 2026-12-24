import { attachmentPath } from "@devidian/shared";
import { useEffect, useState } from "react";
import { apiFetch } from "../../../lib/api.js";

export type FileContent =
  | { state: "loading" }
  | { state: "failed" }
  | { state: "too-large" }
  | { state: "ready"; bytes: Uint8Array };

async function load(id: string, most: number): Promise<FileContent> {
  const response = await apiFetch(attachmentPath(id));
  if (Number(response.headers.get("content-length") ?? 0) > most) {
    await response.body?.cancel();
    return { state: "too-large" };
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > most) {
    return { state: "too-large" };
  }
  return { state: "ready", bytes };
}

// What is in a file, unless it has more bytes than this.
export function useFileContent(id: string, most: number) {
  const [content, setContent] = useState<FileContent>({ state: "loading" });
  useEffect(() => {
    const gone = new AbortController();
    const show = (next: FileContent) => {
      if (!gone.signal.aborted) {
        setContent(next);
      }
    };
    load(id, most).then(show, () => {
      show({ state: "failed" });
    });
    return () => {
      gone.abort();
    };
  }, [id, most]);
  return content;
}
