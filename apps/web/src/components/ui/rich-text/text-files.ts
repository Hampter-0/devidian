import { attachmentPath, fileType } from "@devidian/shared";
import { Extension, type Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { fileIdOf } from "../../../lib/file-links.js";
import { pickFiles } from "../../../lib/pick-files.js";
import { toMarkdown } from "./markdown.js";
import { pastedFiles } from "./pasted-files.js";

export interface PlacedFile {
  id: string;
  name: string;
}

// Puts an uploaded file where it was dropped and gives the whole text; undefined when the
// editor is gone by then.
export type PlaceFile = (file: PlacedFile) => string | undefined;

// What a text does with files that are put in it.
export interface TextFilesHandlers {
  onImages: (files: File[], place: PlaceFile) => void;
  // A text that doesn't show files itself leaves the place alone.
  onFiles: (files: File[], place: PlaceFile) => void;
  onOpenFile: (file: PlacedFile) => void;
}

interface FilesStorage {
  handlers?: TextFilesHandlers;
}

declare module "@tiptap/core" {
  interface Storage {
    textFiles: FilesStorage;
  }
}

const isImageName = (name: string) => fileType(name).kind === "image";
const isImage = ({ name }: File) => isImageName(name);

function fileAt({ type, attrs }: Node): PlacedFile | undefined {
  const id = fileIdOf(attrs.src);
  if (type.name !== "image" || !id) {
    return undefined;
  }
  return { id, name: String(attrs.alt) };
}

// Follows a place in the text while people type on around it.
function keepPlace(editor: Editor, start: number): PlaceFile {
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

// Images go in the text; what happens with the rest is up to the text.
export function takeFiles(editor: Editor, files: File[], at = editor.state.selection.from) {
  const { handlers } = editor.storage.textFiles;
  if (!handlers || files.length === 0) {
    return false;
  }
  const place = keepPlace(editor, at);
  const images = files.filter(isImage);
  const others = files.filter((file) => !isImage(file));
  if (images.length > 0) {
    handlers.onImages(images, place);
  }
  if (others.length > 0) {
    handlers.onFiles(others, place);
  }
  return true;
}

export function pickTextFiles(editor: Editor, imagesOnly: boolean) {
  const at = editor.state.selection.from;
  pickFiles(
    (files) => {
      if (imagesOnly) {
        takeFiles(editor, files, at);
        return;
      }
      editor.storage.textFiles.handlers?.onFiles(files, keepPlace(editor, at));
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
          handlePaste: (_view, event) => takeFiles(editor, pastedFiles(event.clipboardData)),
          handleDrop: (view, event) => {
            const place = view.posAtCoords({ left: event.clientX, top: event.clientY });
            const taken = takeFiles(editor, [...(event.dataTransfer?.files ?? [])], place?.pos);
            if (taken) {
              event.preventDefault();
            }
            return taken;
          },
          handleDOMEvents: {
            click: (view, event) => {
              const card = (event.target as Element).closest("[data-file]");
              const id = fileIdOf(card?.getAttribute("data-file"));
              // A card in an embedded note opens from there.
              if (!card || !id || card.closest(".ProseMirror") !== view.dom) {
                return false;
              }
              editor.storage.textFiles.handlers?.onOpenFile({ id, name: card.textContent });
              return true;
            },
          },
          handleDoubleClickOn: (_view, _pos, node) => {
            const file = fileAt(node);
            if (!file || !isImageName(file.name)) {
              return false;
            }
            editor.storage.textFiles.handlers?.onOpenFile(file);
            return true;
          },
        },
      }),
    ];
  },
});
