import { filesIn } from "@devidian/shared";
import { FileViewer } from "../../../components/ui/files/FileViewer.js";
import type { ViewerFile } from "../../../components/ui/files/viewer-file.js";

interface NoteFileViewerProps {
  text: string;
  file: ViewerFile;
  onView: (file: ViewerFile | undefined) => void;
}

// Goes through the files of a note in the order of its text.
export function NoteFileViewer({ text, file, onView }: NoteFileViewerProps) {
  const files = filesIn(text);
  return (
    <FileViewer
      files={files}
      file={file}
      onShow={(id) => {
        onView(files.find((item) => item.id === id));
      }}
      onClose={() => {
        onView(undefined);
      }}
    />
  );
}
