import { attachmentPath, CANVAS_TEXT_MAX } from "@devidian/shared";
import { useReactFlow } from "@xyflow/react";
import type { RefObject } from "react";
import { showProblem, showToast } from "../../../components/ui/toasts.js";
import { pickFiles } from "../../../lib/pick-files.js";
import { figurePart } from "../note-view.js";
import { canvasIn, readClipboard, remembered, textOf, writeClipboard } from "./canvas-clipboard.js";
import { fittingText } from "./fit-text.js";
import { nextFigureName } from "./canvas-groups.js";
import { GRID } from "./canvas-model.js";
import { sizeOfNew } from "./drop-place.js";
import { copyPicture, savePicture, USUAL_PICTURE, type PictureOptions } from "./export-image.js";
import { itemUrl } from "./item-link.js";
import { loadImage } from "../../../lib/pictures/load-image.js";
import type { InsertItem } from "./insert-items.js";
import { newDiagram, newFigure, NEW_TEXT, type NewNode } from "./new-items.js";
import { pieceIn } from "./diagrams/parts/piece.js";
import type { PartsState } from "./diagrams/parts/use-parts.js";
import type { Place } from "./sketch-path.js";
import type { DrawingState } from "./use-drawing.js";

// Sends files on their way and says what each became.
export type UploadImages = (
  files: File[],
  onDone: (file: { id: string; name: string }) => void,
) => void;

const TYPED_IN = new Set(["shape", "text", "table", "code", "diagram"]);
const WIDEST = 480;

interface ActionsInput {
  root: RefObject<HTMLElement | null>;
  state: DrawingState;
  title: string;
  onEdit: (id: string) => void;
  onUpload?: UploadImages;
  // The parts of a diagram that are selected, which go before the rest of the canvas.
  parts: PartsState;
}

async function copyWords(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(done);
  } catch {
    showProblem("Could not copy it");
  }
}

export function useCanvasActions({ root, state, title, onEdit, onUpload, parts }: ActionsInput) {
  const flow = useReactFlow();

  function put(item: NewNode, at: Place) {
    const id = state.add(item, at);
    if (TYPED_IN.has(item.kind)) {
      onEdit(id);
    }
  }

  function middle() {
    const box = root.current?.getBoundingClientRect();
    return flow.screenToFlowPosition({
      x: (box?.left ?? 0) + (box?.width ?? 0) / 2,
      y: (box?.top ?? 0) + (box?.height ?? 0) / 2,
    });
  }

  function putAround(item: NewNode, { x, y }: Place) {
    const { width, height } = sizeOfNew(item);
    put(item, { x: x - width / 2, y: y - height / 2 });
  }

  function putInMiddle(item: NewNode) {
    const at = middle();
    const { width, height } = sizeOfNew(item);
    const taken = () =>
      state.drawing.nodes.some(
        ({ position }) =>
          Math.abs(position.x - at.x + width / 2) < GRID &&
          Math.abs(position.y - at.y + height / 2) < GRID,
      );
    while (taken()) {
      at.x += 2 * GRID;
      at.y += 2 * GRID;
    }
    putAround(item, at);
  }

  // It gets as large as its code makes it, so it goes beside everything else.
  function putBeside(item: NewNode) {
    const outer = state.drawing.nodes.filter(({ parentId }) => !parentId);
    if (outer.length === 0) {
      putInMiddle(item);
      return;
    }
    const ends = outer.map(({ position, measured }) => position.x + (measured?.width ?? 0));
    const tops = outer.map(({ position }) => position.y);
    put(item, { x: Math.max(...ends) + 120, y: Math.min(...tops) });
  }

  async function putImage({ id, name }: { id: string; name: string }, at: Place) {
    const src = attachmentPath(id);
    try {
      const { naturalWidth, naturalHeight } = await loadImage(src);
      const scale = Math.min(1, WIDEST / Math.max(naturalWidth, naturalHeight));
      const width = Math.max(1, Math.round(naturalWidth * scale));
      const height = Math.max(1, Math.round(naturalHeight * scale));
      putAround({ kind: "image", color: "default", text: name, src, width, height }, at);
    } catch {
      showProblem(`Could not show ${name}`);
    }
  }

  function addImages(files: File[], at = middle()) {
    const images = files.filter(({ type }) => type.startsWith("image/"));
    if (images.length === 0 || !onUpload) {
      return false;
    }
    let placed = 0;
    onUpload(images, (file) => {
      const by = placed * 2 * GRID;
      placed += 1;
      void putImage(file, { x: at.x + by, y: at.y + by });
    });
    return true;
  }

  function insert(item: InsertItem) {
    const made = item.make?.();
    if (made?.kind === "diagram") {
      putBeside(made);
    } else if (made) {
      putInMiddle(made);
    }
    if (item.action === "figure") {
      putInMiddle(newFigure(nextFigureName(state.drawing.nodes)));
    }
    if (item.action === "image") {
      pickFiles((files) => addImages(files), { imagesOnly: true });
    }
  }

  // Something from a canvas comes as it was, and other words become text.
  function pasteText(text: string) {
    if (parts.paste(text)) {
      return;
    }
    const piece = pieceIn(text);
    if (piece) {
      putInMiddle(newDiagram(piece.diagram, piece.code));
      return;
    }
    const part = canvasIn(text);
    if (part) {
      state.paste(part);
      return;
    }
    if (text.trim()) {
      const words = { ...NEW_TEXT, text: text.trim().slice(0, CANVAS_TEXT_MAX) };
      state.add(fittingText(words), middle());
    }
  }

  async function withPicture(make: (element: HTMLElement) => Promise<void>) {
    try {
      if (root.current) {
        await make(root.current);
      }
    } catch {
      showProblem("Could not make the picture");
    }
  }

  const chosenText = () => {
    if (parts.keys.length > 0) {
      return remembered(parts.copied());
    }
    return textOf(state.chosen());
  };
  const copy = () => writeClipboard(chosenText());
  const remove = () => {
    if (parts.any) {
      parts.remove();
      return;
    }
    state.remove();
  };

  return {
    put,
    putAround,
    insert,
    addImages,
    pasteText,
    copy,
    chosenText,
    remove,
    cut: async () => {
      await copy();
      remove();
    },
    paste: async () => {
      pasteText(await readClipboard());
    },
    copyLink: (id: string) => copyWords(itemUrl(id), "Link copied"),
    copyEmbed: (figure: string) =>
      copyWords(`![[${title}#${figurePart(figure)}]]`, "Copied. Paste it in a note."),
    copyPicture: (type: "png" | "svg") =>
      withPicture((element) => copyPicture(element, state.drawing, type)),
    savePicture: (options: Partial<PictureOptions>) =>
      withPicture((element) =>
        savePicture(element, state.drawing, title, { ...USUAL_PICTURE, ...options }),
      ),
  };
}

export type CanvasActions = ReturnType<typeof useCanvasActions>;
