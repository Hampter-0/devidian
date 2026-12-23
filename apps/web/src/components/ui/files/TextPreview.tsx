import { attachmentPath } from "@devidian/shared";
import { useEffect, useState } from "react";
import { apiFetch } from "../../../lib/api.js";
import { NoPreview } from "./NoPreview.js";

export function TextPreview({ id, name }: { id: string; name: string }) {
  const [text, setText] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    apiFetch(attachmentPath(id))
      .then((response) => response.text())
      .then((content) => {
        if (active) {
          setText(content);
        }
      })
      .catch(() => {
        setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (failed) {
    return <NoPreview id={id} name={name} />;
  }
  return (
    <pre className="m-auto max-h-full w-full max-w-4xl overflow-auto rounded-lg border border-border bg-panel p-5 font-mono text-sm whitespace-pre-wrap">
      {text}
    </pre>
  );
}
