import type { Attachment } from "@devidian/shared";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FileViewer } from "../../../components/ui/files/FileViewer.js";
import { useTaskFiles } from "./use-task-files.js";

function DeleteFileDialog({ file }: { file: Attachment }) {
  const { askDelete, remove } = useTaskFiles();
  function close() {
    askDelete(undefined);
  }
  return (
    <Dialog
      open
      title="Delete this attachment?"
      description={`${file.name} is gone for everyone. You can't undo this.`}
      onOpenChange={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove(file)}>
            Delete
          </Button>
        </>
      }
    />
  );
}

// What opens over the task about one of its files.
export function TaskFileDialogs() {
  const { opened, open, close, deleting, askDelete, canDelete } = useTaskFiles();
  const known = opened?.among.find(({ id }) => id === opened.file.id);
  let onDelete: (() => void) | undefined;
  if (known && canDelete(known)) {
    onDelete = () => {
      askDelete(known);
    };
  }
  return (
    <>
      {opened && (
        <FileViewer
          files={opened.among}
          file={opened.file}
          onShow={(id) => {
            const next = opened.among.find((file) => file.id === id);
            if (next) {
              open(next);
            }
          }}
          onClose={close}
          onDelete={onDelete}
        />
      )}
      {deleting && <DeleteFileDialog file={deleting} />}
    </>
  );
}
