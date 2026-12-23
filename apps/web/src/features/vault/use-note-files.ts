import { useState } from "react";
import { useUploads } from "../../components/ui/files/use-uploads.js";
import type { ViewerFile } from "../../components/ui/files/viewer-file.js";
import type { PlaceFile } from "../../components/ui/rich-text/text-files.js";
import { vaultUploadUrl } from "./vault.api.js";

// The images and files in a note: all of them have a place in its text.
export function useNoteFiles(base: string, noteId: string) {
  const { uploads, add } = useUploads(noteId, (name) => vaultUploadUrl(base, name));
  const [viewing, setViewing] = useState<ViewerFile>();

  function put(files: File[], place: PlaceFile) {
    add(files, place);
  }

  return {
    uploads,
    // One that failed isn't on its way any more.
    uploading: uploads.some(({ error }) => error === undefined),
    viewing,
    view: setViewing,
    handlers: { onImages: put, onFiles: put, onOpenFile: setViewing },
  };
}
