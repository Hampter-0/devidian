import { NOTE_TITLE_MAX, noteTitleSchema } from "@devidian/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import type { PickedTemplate } from "../use-daily.js";
import { useVaultContext } from "../vault-context.js";

function failureOf(error: unknown) {
  if (error instanceof ApiError && error.status < 500) {
    return error.message;
  }
  return "Could not make the note. Try again.";
}

// Asks for the name first, as the template can have it in its text.
export function FromTemplateDialog({ picked }: { picked: PickedTemplate }) {
  const { setPicked, addFromTemplate } = useVaultContext();
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  function close() {
    setPicked(undefined);
  }

  async function save() {
    const parsed = noteTitleSchema.safeParse(title);
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message);
      return;
    }
    setBusy(true);
    try {
      await addFromTemplate(picked, parsed.data);
    } catch (error) {
      setProblem(failureOf(error));
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      title={`New note from ${picked.title}`}
      onOpenChange={close}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            Create
          </Button>
        </>
      }
    >
      <FormField
        autoFocus
        label="Name"
        maxLength={NOTE_TITLE_MAX}
        value={title}
        error={problem}
        onChange={(event) => {
          setTitle(event.target.value);
          setProblem(undefined);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !busy) {
            event.preventDefault();
            void save();
          }
        }}
      />
    </Dialog>
  );
}
