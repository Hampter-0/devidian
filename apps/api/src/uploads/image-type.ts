export interface ImageType {
  extension: string;
  mimeType: string;
}

const signatures: { bytes: number[]; type: ImageType }[] = [
  { bytes: [0x89, 0x50, 0x4e, 0x47], type: { extension: "png", mimeType: "image/png" } },
  { bytes: [0xff, 0xd8, 0xff], type: { extension: "jpg", mimeType: "image/jpeg" } },
];

function isWebp(file: Buffer) {
  return file.toString("ascii", 0, 4) === "RIFF" && file.toString("ascii", 8, 12) === "WEBP";
}

function isSvg(file: Buffer) {
  const start = file.toString("utf8", 0, 1024).trimStart().toLowerCase();
  return start.startsWith("<svg") || (start.startsWith("<?xml") && start.includes("<svg"));
}

// Checks the file's content, not the Content-Type header the client claims.
export function detectImageType(file: Buffer): ImageType | undefined {
  const match = signatures.find(({ bytes }) => bytes.every((byte, i) => file[i] === byte));
  if (match) {
    return match.type;
  }
  if (isWebp(file)) {
    return { extension: "webp", mimeType: "image/webp" };
  }
  if (isSvg(file)) {
    return { extension: "svg", mimeType: "image/svg+xml" };
  }
  return undefined;
}

export function mimeTypeFor(fileName: string) {
  const types: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    webp: "image/webp",
    svg: "image/svg+xml",
  };
  return types[fileName.split(".").pop() ?? ""];
}

// Every PNG starts with its size.
export function pngSize(file: Buffer) {
  if (detectImageType(file)?.extension !== "png" || file.length < 24) {
    return undefined;
  }
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
}
