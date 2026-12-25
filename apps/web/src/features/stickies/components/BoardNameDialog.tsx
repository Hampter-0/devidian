import { STICKY_NAME_MAX, type StickyLayout } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { cn } from "../../../lib/cn.js";
import { LAYOUTS } from "../layouts.js";

interface BoardNameDialogProps {
  // Missing for a new one, which starts with a layout too.
  name?: string;
  onSave: (name: string, layout: StickyLayout) => Promise<void>;
  onClose: () => void;
}

function wordsFor(name: string | undefined) {
  if (name === undefined) {
    return { title: "New board", button: "Create board" };
  }
  return { title: "Rename board", button: "Save" };
}

export function BoardNameDialog({ name, onSave, onClose }: BoardNameDialogProps) {
  const [draft, setDraft] = useState(name ?? "");
  const [layout, setLayout] = useState<StickyLayout>("blank");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const words = wordsFor(name);

  async function save() {
    setPending(true);
    setFailed(false);
    try {
      await onSave(draft.trim(), layout);
      onClose();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      title={words.title}
      onOpenChange={onClose}
      footer={
        <Button type="submit" form="board-form" disabled={pending || !draft.trim()}>
          {words.button}
        </Button>
      }
    >
      <form
        id="board-form"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <FormField
          label="Name"
          autoFocus
          maxLength={STICKY_NAME_MAX}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
        />
        {name === undefined && (
          <div role="radiogroup" aria-label="Layout" className="grid gap-2 sm:grid-cols-3">
            {LAYOUTS.map(({ value, label, description }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={value === layout}
                onClick={() => {
                  setLayout(value);
                }}
                className={cn(
                  "cursor-pointer rounded-lg border border-border bg-panel-raised p-3 text-left hover:border-text-muted/40",
                  value === layout && "border-obsidian-500 hover:border-obsidian-500",
                )}
              >
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-text-muted">{description}</span>
              </button>
            ))}
          </div>
        )}
        {failed && <Alert>Something went wrong. Try again.</Alert>}
      </form>
    </Dialog>
  );
}
