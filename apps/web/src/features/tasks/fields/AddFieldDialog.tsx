import type { CreateFieldInput, Field } from "@devidian/shared";
import { useState } from "react";
import { Dialog } from "../../../components/ui/Dialog.js";
import { cn } from "../../../lib/cn.js";
import { FieldLibrary } from "./FieldLibrary.js";
import { NewFieldForm } from "./NewFieldForm.js";
import type { FieldActions } from "./use-fields.js";

interface AddFieldDialogProps {
  open: boolean;
  projectKey: string;
  fields: FieldActions;
  // Set to edit a field instead of adding one.
  editing?: Field;
  onOpenChange: (open: boolean) => void;
  onAdded?: (field: Field) => void;
}

type Tab = "new" | "library";

const TAB = "cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium";

function titleOf(editing: Field | undefined) {
  if (editing) {
    return "Edit field";
  }
  return "Add field";
}

export function AddFieldDialog({ open, onOpenChange, ...props }: AddFieldDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={titleOf(props.editing)}
      className="max-w-xl"
    >
      {open && (
        <DialogBody
          {...props}
          onClose={() => {
            onOpenChange(false);
          }}
        />
      )}
    </Dialog>
  );
}

type DialogBodyProps = Omit<AddFieldDialogProps, "open" | "onOpenChange"> & { onClose: () => void };

function DialogBody({ projectKey, fields, editing, onAdded, onClose }: DialogBodyProps) {
  const [tab, setTab] = useState<Tab>("new");
  const own = fields.fieldsFor(projectKey);

  async function save(input: CreateFieldInput) {
    if (editing) {
      const { type: _type, ...changes } = input;
      const saved = await fields.update(editing, changes);
      if (saved) {
        onClose();
      }
      return saved;
    }
    const created = await fields.create(projectKey, input);
    if (!created) {
      return false;
    }
    onAdded?.(created);
    onClose();
    return true;
  }

  function tabButton(value: Tab, label: string) {
    return (
      <button
        type="button"
        role="tab"
        aria-selected={tab === value}
        className={cn(TAB, tab === value && "bg-obsidian-500/20 text-obsidian-300")}
        onClick={() => {
          setTab(value);
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <>
      {!editing && (
        <div role="tablist" className="-mt-2 flex gap-1 border-b border-border pb-3">
          {tabButton("new", "New field")}
          {tabButton("library", "From library")}
        </div>
      )}
      {tab === "new" && (
        <NewFieldForm fields={own} editing={editing} onSave={save} onCancel={onClose} />
      )}
      {tab === "library" && (
        <FieldLibrary
          added={own}
          onPick={(field) => {
            void fields.addFromLibrary(projectKey, field).then(() => {
              onAdded?.(field);
              onClose();
            });
          }}
        />
      )}
    </>
  );
}
