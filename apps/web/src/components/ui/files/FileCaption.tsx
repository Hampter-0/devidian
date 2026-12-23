import { fileType } from "@devidian/shared";
import { downloadLink } from "../../../lib/file-links.js";

// What kind of file it is, with a link to save it.
export function FileCaption({ id, name }: { id: string; name: string }) {
  return (
    <span className="block truncate text-xs text-text-muted">
      {fileType(name).label}
      <span aria-hidden> · </span>
      <a
        href={downloadLink(id)}
        download={name}
        aria-label={`Download ${name}`}
        className="relative z-20 hover:text-text hover:underline"
      >
        Download
      </a>
    </span>
  );
}
