import { Dialog } from "radix-ui";
import type { KeyboardEvent } from "react";
import { ViewerPage } from "./ViewerPage.js";
import { ViewerStrip } from "./ViewerStrip.js";
import type { ViewerFile } from "./viewer-file.js";

interface FileViewerProps {
  files: ViewerFile[];
  file: ViewerFile;
  onShow: (id: string) => void;
  onClose: () => void;
  // Left out for a file that can't be deleted.
  onDelete?: () => void;
}

// Shows files one at a time over the whole window.
export function FileViewer({ files, file, onShow, onClose, onDelete }: FileViewerProps) {
  const several = files.length > 1;

  function step(by: number) {
    const index = files.findIndex(({ id }) => id === file.id);
    const next = files[(index + by + files.length) % files.length];
    if (next) {
      onShow(next.id);
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    // In a player the arrows go through the video.
    if (!several || event.target instanceof HTMLMediaElement) {
      return;
    }
    if (event.key === "ArrowLeft") {
      step(-1);
    }
    if (event.key === "ArrowRight") {
      step(1);
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={handleKeyDown}
          className="fixed inset-0 z-50 flex flex-col bg-bg outline-none"
        >
          <ViewerPage
            key={file.id}
            file={file}
            onStep={(several && step) || undefined}
            onDelete={onDelete}
          />
          {several && <ViewerStrip files={files} id={file.id} onPick={onShow} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
