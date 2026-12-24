import { useRouter } from "@tanstack/react-router";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { FileViewer } from "../../../components/ui/files/FileViewer.js";
import type { ViewerFile } from "../../../components/ui/files/viewer-file.js";
import { rememberItem } from "../recent-items.js";
import type { SearchItem } from "../search-items.js";
import { SearchPanel, type SearchPanelProps } from "./SearchPanel.js";

interface SearchDialogProps extends Omit<SearchPanelProps, "onPick"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Finds everything in the workspace, and goes there.
export function SearchDialog({ open, onOpenChange, ...panel }: SearchDialogProps) {
  const router = useRouter();
  const [file, setFile] = useState<ViewerFile>();
  // What was picked gets the focus, rather than what had it before.
  const picked = useRef(false);

  function pick(item: SearchItem, newTab: boolean) {
    const { target } = item;
    rememberItem(panel.viewer.userId, item);
    if ("href" in target && newTab) {
      window.open(target.href, "_blank", "noopener");
      return;
    }
    picked.current = true;
    onOpenChange(false);
    if ("href" in target) {
      router.history.push(target.href);
    }
    if ("file" in target) {
      setFile(target.file);
    }
    if ("run" in target) {
      target.run();
    }
  }

  return (
    <>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
          <Dialog.Content
            aria-describedby={undefined}
            onOpenAutoFocus={() => {
              picked.current = false;
            }}
            onCloseAutoFocus={(event) => {
              if (picked.current) {
                event.preventDefault();
              }
            }}
            className="fixed top-3 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-2xl shadow-black/40 outline-none sm:top-[12vh] sm:max-h-[70vh]"
          >
            <Dialog.Title className="sr-only">Search</Dialog.Title>
            <SearchPanel {...panel} onPick={pick} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {file && (
        <FileViewer
          files={[file]}
          file={file}
          onShow={() => undefined}
          onClose={() => {
            setFile(undefined);
          }}
        />
      )}
    </>
  );
}
