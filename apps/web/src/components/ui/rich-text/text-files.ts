import { attachmentPath, fileType } from "@devidian/shared";
import { Extension, type Editor } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { fileIdOf } from "../../../lib/file-links.js";
import { pickFiles } from "../../../lib/pick-files.js";
import { toMarkdown } from "./markdown.js";
import { pastedFiles } from "./pasted-files.js";

export interface PlacedImage {
  id: string;
  name: string;
}

// Puts an uploaded image where it was dropped and gives the whole text; undefined when the
// editor is gone by then.
export type PlaceImage = (image: PlacedImage) => string | undefined;

// What a text does with files that are put in it.
export interface TextFilesHandlers {
  onImages: (files: File[], place: PlaceImage) => void;
  onFiles: (files: File[]) => void;
  onOpenImage: (image: PlacedImage) => void;
}

interface FilesStorage {
  handlers?: TextFilesHandlers;
}

declare module "@tiptap/core" {
  interface Storage {
    textFiles: FilesStorage;
  }
}

const isImage = ({ name }: File) => fileType(name).kind === "image";

// Follows a place in the text while people type on around it.
function keepPlace(editor: Editor, start: number): PlaceImage {
  let place = start;
  editor.on("transaction", ({ transaction }) => {
    place = transaction.mapping.map(place);
  });
  return ({ id, name }) => {
    if (editor.isDestroyed) {
      return undefined;
    }
    const alt = name.replace(/[[\]\\]/g, "");
    const image = { type: "image", attrs: { src: attachmentPath(id), alt } };
    const size = editor.state.doc.content.size;
    const at = Math.min(place, size);
    const inLastBlock = editor.state.doc.resolve(at).indexAfter(0) >= editor.state.doc.childCount;
    const content = [{ type: "paragraph", content: [image] }];
    if (!inLastBlock) {
      editor.commands.insertContentAt(at, content);
      return toMarkdown(editor.getJSON());
    }
    // Leaves a line under it to type on.
    editor.commands.insertContentAt(at, [...content, { type: "paragraph" }]);
    place = editor.state.doc.content.size - 1;
    return toMarkdown(editor.getJSON());
  };
}

export function setTextFiles(editor: Editor, handlers: TextFilesHandlers | undefined) {
  // React can hide the text for a moment and bring it back with a new editor.
  if (!editor.isDestroyed) {
    editor.storage.textFiles.handlers = handlers;
  }
}

// Images go in the text, the rest goes with it.
function take(editor: Editor, files: File[], at = editor.state.selection.from) {
  const { handlers } = editor.storage.textFiles;
  if (!handlers || files.length === 0) {
    return false;
  }
  const images = files.filter(isImage);
  const others = files.filter((file) => !isImage(file));
  if (images.length > 0) {
    handlers.onImages(images, keepPlace(editor, at));
  }
  if (others.length > 0) {
    handlers.onFiles(others);
  }
  return true;
}

export function pickTextFiles(editor: Editor, imagesOnly: boolean) {
  const at = editor.state.selection.from;
  pickFiles(
    (files) => {
      if (imagesOnly) {
        take(editor, files, at);
        return;
      }
      editor.storage.textFiles.handlers?.onFiles(files);
    },
    { imagesOnly },
  );
}

// Takes files that are pasted or dropped in the text.
export const TextFiles = Extension.create<object, FilesStorage>({
  name: "textFiles",
  addStorage: () => ({ handlers: undefined }),
  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin({
        props: {
          handlePaste: (_view, event) => take(editor, pastedFiles(event.clipboardData)),
          handleDrop: (view, event) => {
            const place = view.posAtCoords({ left: event.clientX, top: event.clientY });
            const taken = take(editor, [...(event.dataTransfer?.files ?? [])], place?.pos);
            if (taken) {
              event.preventDefault();
            }
            return taken;
          },
          handleDoubleClickOn: (_view, _pos, { type, attrs }) => {
            const id = fileIdOf(attrs.src);
            if (type.name !== "image" || !id) {
              return false;
            }
            const { handlers } = editor.storage.textFiles;
            handlers?.onOpenImage({ id, name: String(attrs.alt) });
            return true;
          },
        },
      }),
    ];
  },
});
