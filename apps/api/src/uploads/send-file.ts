import { fileType } from "@devidian/shared";
import type { FastifyReply } from "fastify";
import { parseRange } from "./byte-range.js";
import type { FileStorage } from "./file-storage.js";
import { SVG_CSP } from "./send-image.js";

interface SentFile {
  fileId: string;
  name: string;
  size: number;
  download: boolean;
  // The Range header, if any.
  range: string | undefined;
}

function disposition(name: string, download: boolean) {
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  if (download || fileType(name).kind === "other") {
    return `attachment; filename*=UTF-8''${encoded}`;
  }
  return `inline; filename*=UTF-8''${encoded}`;
}

function contentType(name: string) {
  const { mimeType } = fileType(name);
  if (mimeType === "text/plain") {
    return `${mimeType}; charset=utf-8`;
  }
  return mimeType;
}

export function sendFile(reply: FastifyReply, storage: FileStorage, file: SentFile) {
  const { fileId, name, size } = file;
  void reply
    .header("content-type", contentType(name))
    .header("content-disposition", disposition(name, file.download))
    .header("cache-control", "private, max-age=300")
    .header("x-content-type-options", "nosniff")
    .header("cross-origin-resource-policy", "same-origin")
    .header("accept-ranges", "bytes");
  if (fileType(name).kind === "image") {
    void reply.header("content-security-policy", SVG_CSP);
  }
  const range = parseRange(file.range, size);
  if (range === null) {
    return reply
      .code(416)
      .header("content-range", `bytes */${String(size)}`)
      .send();
  }
  if (!range) {
    return reply.header("content-length", size).send(storage.read(fileId));
  }
  return reply
    .code(206)
    .header("content-length", range.end - range.start + 1)
    .header("content-range", `bytes ${String(range.start)}-${String(range.end)}/${String(size)}`)
    .send(storage.read(fileId, range));
}
