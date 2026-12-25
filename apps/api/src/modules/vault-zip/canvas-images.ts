import { attachmentPath, type Canvas, type CanvasNode } from "@devidian/shared";
import type { ReadCanvas } from "./json-canvas.js";

type FileAt = (path: string) => { id: string } | undefined;

// Points the images at the files that came along. One without a file keeps its place and its name.
export function withImportedImages(drawing: ReadCanvas | undefined, fileAt: FileAt): Canvas | null {
  if (!drawing) {
    return null;
  }
  const { canvas, files } = drawing;
  const nodes = canvas.nodes.map((node): CanvasNode => {
    if (node.kind !== "image") {
      return node;
    }
    const file = fileAt(files.get(node.id) ?? "");
    if (file) {
      return { ...node, src: attachmentPath(file.id) };
    }
    const { src: _gone, ...rest } = node;
    return { ...rest, kind: "shape", shape: "rounded", icon: null, textSize: "medium" };
  });
  return { ...canvas, nodes };
}
