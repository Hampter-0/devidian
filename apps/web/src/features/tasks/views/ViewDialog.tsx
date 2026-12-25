import { createViewSchema, type SavedView } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";

const detailsSchema = createViewSchema.pick({ name: true, shared: true });

export interface ViewDetails {
  name: string;
  shared: boolean;
}

interface ViewDialogProps {
  // The view to change; a new one without it.
  view?: SavedView;
  onSave: (details: ViewDetails) => Promise<void>;
  onClose: () => void;
}

function titleOf(view: SavedView | undefined) {
  if (view) {
    return "Rename or share view";
  }
  return "Save as new view";
}

export function ViewDialog({ view, onSave, onClose }: ViewDialogProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    const parsed = detailsSchema.safeParse({ ...values, shared: values.shared === "on" });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setPending(true);
    setFailed(false);
    try {
      await onSave(parsed.data);
      onClose();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={titleOf(view)}
      description="Keeps the layout, filters, sorting and grouping."
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="View name"
          name="name"
          defaultValue={view?.name}
          placeholder="Overdue this week"
          autoFocus
          error={errors.name}
        />
        <div className="space-y-1">
          <Checkbox
            label="Share with everyone in the workspace"
            name="shared"
            defaultChecked={view?.shared}
          />
          <p className="pl-6.5 text-sm text-text-muted">
            They only see tasks of projects they can open.
          </p>
        </div>
        {failed && <Alert>Could not save the view. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save view
        </Button>
      </form>
    </Dialog>
  );
}
