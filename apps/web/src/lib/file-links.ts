import { attachmentPath } from "@devidian/shared";

const OWN = /^\/api\/attachments\/([0-9a-f-]{36})\/file$/;

export function downloadLink(id: string) {
  return `${attachmentPath(id)}?download=true`;
}

// Which of our files an address leads to; undefined for one from elsewhere.
export function fileIdOf(src: unknown) {
  if (typeof src !== "string") {
    return undefined;
  }
  return OWN.exec(src)?.[1];
}
