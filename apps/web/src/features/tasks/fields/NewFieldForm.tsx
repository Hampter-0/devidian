import type { Field } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { Input } from "../../../components/ui/Input.js";
import { Label } from "../../../components/ui/Label.js";
import { inputOf, type FieldDraft } from "./field-draft.js";
import { FIELD_TYPE_INFO } from "./field-types.js";
import { FieldTypeMenu } from "./FieldTypeMenu.js";
import { TypeSettings } from "./TypeSettings.js";
import { useFieldDraft } from "./use-field-draft.js";

interface NewFieldFormProps {
  // The project's fields, for formulas and lookups.
  fields: Field[];
  editing?: Field;
  onSave: (input: ReturnType<typeof inputOf>) => Promise<boolean>;
  onCancel: () => void;
}

function saveLabel(editing: Field | undefined) {
  if (editing) {
    return "Save field";
  }
  return "Create field";
}

export function NewFieldForm({ fields, editing, onSave, onCancel }: NewFieldFormProps) {
  const form = useFieldDraft(editing);
  const { draft } = form;
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.tryToSave()) {
      return;
    }
    setSaving(true);
    const saved = await onSave(inputOf(draft));
    setSaving(false);
    setFailed(!saved);
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <div className="space-y-2">
          <Label htmlFor="field-name">
            Field title <span className="text-danger">*</span>
          </Label>
          <Input
            id="field-name"
            autoFocus
            value={draft.name}
            maxLength={60}
            placeholder={FIELD_TYPE_INFO[draft.type].placeholder}
            onChange={(event) => {
              form.change({ name: event.target.value });
            }}
          />
        </div>
        <FieldTypeMenu
          type={draft.type}
          disabled={editing !== undefined}
          onChange={form.changeType}
        />
      </div>
      <Description draft={draft} onChange={form.change} />
      <TypeSettings
        draft={draft}
        fields={fields}
        editing={editing}
        onConfig={form.changeConfig}
        onOptions={(options) => {
          form.change({ options });
        }}
      />
      <Checkbox
        label="Add to the workspace field library"
        checked={draft.inLibrary}
        onChange={(event) => {
          form.change({ inLibrary: event.target.checked });
        }}
      />
      {FIELD_TYPE_INFO[draft.type].notifies && (
        <Checkbox
          label="Notify collaborators when this field's value changes"
          checked={draft.notify}
          onChange={(event) => {
            form.change({ notify: event.target.checked });
          }}
        />
      )}
      {form.problem && <p className="text-sm text-danger">{form.problem}</p>}
      {failed && <Alert>The field couldn't be saved. Check the formula and try again.</Alert>}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saveLabel(editing)}
        </Button>
      </div>
    </form>
  );
}

interface DescriptionProps {
  draft: FieldDraft;
  onChange: (changes: Partial<FieldDraft>) => void;
}

function Description({ draft, onChange }: DescriptionProps) {
  if (draft.description === null) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="self-start"
        onClick={() => {
          onChange({ description: "" });
        }}
      >
        <Plus className="size-4" />
        Add description
      </Button>
    );
  }
  return (
    <div className="space-y-2">
      <Label htmlFor="field-description">Description</Label>
      <textarea
        id="field-description"
        value={draft.description}
        maxLength={500}
        rows={2}
        className="w-full resize-none rounded-lg border border-border bg-panel-raised px-3.5 py-2.5 text-sm outline-none focus-visible:border-obsidian-500"
        onChange={(event) => {
          onChange({ description: event.target.value });
        }}
      />
    </div>
  );
}
