import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { useVaultContext } from "../vault-context.js";
import { isInside, type TreeItem } from "../vault-tree.js";

function countLabel(count: number) {
  if (count === 1) {
    return "the note";
  }
  return `the ${String(count)} notes`;
}

export function DeleteItemDialog({ item }: { item: TreeItem }) {
  const { vault, setDeleting, remove } = useVaultContext();
  const inside = vault.notes.filter(({ folderId }) => isInside(vault.folders, folderId, item.id));
  let description = "This can't be undone.";
  if (inside.length > 0) {
    description = `This also deletes ${countLabel(inside.length)} in it, and can't be undone.`;
  }
  function close() {
    setDeleting(undefined);
  }
  return (
    <Dialog
      open
      title={`Delete ${item.name}?`}
      description={description}
      onOpenChange={close}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove(item)}>
            Delete
          </Button>
        </>
      }
    />
  );
}
