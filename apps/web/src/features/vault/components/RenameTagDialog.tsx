import { renamedTag, tagSchema } from "@devidian/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { allTags, notesWithTag } from "../tag-tree.js";
import { useVaultContext } from "../vault-context.js";

function countLabel(count: number) {
  if (count === 1) {
    return "1 note";
  }
  return `${String(count)} notes`;
}

export function RenameTagDialog({ tag }: { tag: string }) {
  const { vault, filter, setRenamingTag, renameTag } = useVaultContext();
  const [name, setName] = useState(tag);
  const parsed = tagSchema.safeParse(name);
  const exists =
    parsed.data?.toLowerCase() !== tag.toLowerCase() &&
    allTags(vault.notes).some((other) => other.toLowerCase() === parsed.data?.toLowerCase());
  let hint = "Tags under it move along.";
  if (exists) {
    hint = "This tag is already there, so the two become one.";
  }
  function close() {
    setRenamingTag(undefined);
  }
  function save() {
    if (parsed.success) {
      if (filter.tag) {
        filter.showTag(renamedTag(filter.tag, tag, parsed.data));
      }
      void renameTag(tag, parsed.data);
    }
  }
  return (
    <Dialog
      open
      title={`Rename #${tag}`}
      description={`This changes ${countLabel(notesWithTag(vault.notes, tag).length)}.`}
      onOpenChange={close}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!parsed.success || parsed.data === tag} onClick={save}>
            Rename
          </Button>
        </>
      }
    >
      <FormField
        autoFocus
        label="New name"
        value={name}
        hint={hint}
        error={parsed.error?.issues[0]?.message}
        onChange={(event) => {
          setName(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && parsed.data !== tag) {
            event.preventDefault();
            save();
          }
        }}
      />
    </Dialog>
  );
}
