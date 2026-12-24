export type FileKind =
  "image" | "pdf" | "video" | "audio" | "text" | "markdown" | "sheet" | "other";

export interface FileType {
  kind: FileKind;
  mimeType: string;
  // To show next to the name.
  label: string;
}

const image = (mimeType: string, label: string): FileType => ({ kind: "image", mimeType, label });
const video = (mimeType: string): FileType => ({ kind: "video", mimeType, label: "Video" });
const audio = (mimeType: string): FileType => ({ kind: "audio", mimeType, label: "Audio" });
// Code and markup are shown as they are written, so nobody can upload a page that runs.
const text = (label: string): FileType => ({ kind: "text", mimeType: "text/plain", label });
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const sheet = (mimeType: string, label: string): FileType => ({ kind: "sheet", mimeType, label });
const markdown: FileType = { kind: "markdown", mimeType: "text/plain", label: "Markdown" };
const other = (label: string): FileType => ({
  kind: "other",
  mimeType: "application/octet-stream",
  label,
});

const TYPES: Record<string, FileType> = {
  png: image("image/png", "PNG image"),
  jpg: image("image/jpeg", "JPG image"),
  jpeg: image("image/jpeg", "JPG image"),
  gif: image("image/gif", "GIF image"),
  webp: image("image/webp", "WebP image"),
  avif: image("image/avif", "AVIF image"),
  bmp: image("image/bmp", "BMP image"),
  svg: image("image/svg+xml", "SVG image"),
  pdf: { kind: "pdf", mimeType: "application/pdf", label: "PDF" },
  mp4: video("video/mp4"),
  m4v: video("video/mp4"),
  mov: video("video/quicktime"),
  webm: video("video/webm"),
  mp3: audio("audio/mpeg"),
  m4a: audio("audio/mp4"),
  wav: audio("audio/wav"),
  ogg: audio("audio/ogg"),
  txt: text("Text file"),
  log: text("Text file"),
  md: markdown,
  markdown,
  csv: sheet("text/plain", "CSV"),
  tsv: sheet("text/plain", "TSV"),
  json: text("JSON"),
  xml: text("XML"),
  yml: text("YAML"),
  yaml: text("YAML"),
  html: text("HTML"),
  css: text("CSS"),
  js: text("JavaScript"),
  ts: text("TypeScript"),
  tsx: text("TypeScript"),
  sql: text("SQL"),
  doc: other("Word document"),
  docx: other("Word document"),
  xls: other("Spreadsheet"),
  xlsx: sheet(XLSX, "Spreadsheet"),
  xlsm: sheet(XLSX, "Spreadsheet"),
  ppt: other("Presentation"),
  pptx: other("Presentation"),
  zip: other("ZIP file"),
};

function namedAfter(extension: string) {
  if (extension === "") {
    return "File";
  }
  return `${extension.toUpperCase()} file`;
}

// Goes by the name alone: what a browser says about a file isn't to be trusted.
export function fileType(name: string): FileType {
  const extension = /\.([^.]+)$/.exec(name)?.[1] ?? "";
  return TYPES[extension.toLowerCase()] ?? other(namedAfter(extension));
}

const UNITS = ["KB", "MB", "GB"];

export function fileSize(bytes: number) {
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1000 && unit < UNITS.length - 1) {
    size /= 1024;
    unit += 1;
  }
  if (size >= 10 || unit === 0) {
    return `${String(Math.ceil(size))} ${UNITS[unit] ?? ""}`;
  }
  return `${size.toFixed(1)} ${UNITS[unit] ?? ""}`;
}
