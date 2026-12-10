import type { IncomingHttpHeaders } from "node:http";

export function toFetchHeaders(source: IncomingHttpHeaders) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(source)) {
    if (value !== undefined) {
      headers.set(name, String(value));
    }
  }
  return headers;
}
