import { strToU8, Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { Readable } from "node:stream";

export interface ZipEntry {
  path: string;
  content: string | Readable;
}

// Makes a zip while it is being sent, so a big one never sits in memory.
export function writeZip(entries: AsyncIterable<ZipEntry> | Iterable<ZipEntry>) {
  async function* chunks() {
    let ready: Uint8Array[] = [];
    let problem: Error | undefined;
    const zip = new Zip((error, chunk) => {
      if (error) {
        problem = error;
        return;
      }
      ready.push(chunk);
    });
    function* take() {
      if (problem) {
        throw problem;
      }
      const taken = ready;
      ready = [];
      yield* taken;
    }
    for await (const { path, content } of entries) {
      if (typeof content === "string") {
        const text = new ZipDeflate(path, { level: 6 });
        zip.add(text);
        text.push(strToU8(content), true);
        yield* take();
        continue;
      }
      // Pictures and most other files are packed already.
      const file = new ZipPassThrough(path);
      zip.add(file);
      for await (const chunk of content) {
        file.push(chunk as Uint8Array);
        yield* take();
      }
      file.push(new Uint8Array(0), true);
      yield* take();
    }
    zip.end();
    yield* take();
  }
  return Readable.from(chunks());
}
