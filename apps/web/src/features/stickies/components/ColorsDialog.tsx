import { STICKY_COLORS_MAX, type StickyColor } from "@devidian/shared";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { ColorPopover } from "../../../components/ui/ColorPopover.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Input } from "../../../components/ui/Input.js";
import { setColors } from "../stickies.api.js";

interface ColorsDialogProps {
  projectKey: string;
  colors: StickyColor[];
  onSaved: (colors: StickyColor[]) => void;
  onClose: () => void;
}

// The colours of notes on every board of the project, and what they stand for.
export function ColorsDialog({ projectKey, colors, onSaved, onClose }: ColorsDialogProps) {
  const [draft, setDraft] = useState(colors);
  const [failed, setFailed] = useState(false);

  function change(id: string, changes: Partial<StickyColor>) {
    setDraft((all) =>
      all.map((one) => {
        if (one.id !== id) {
          return one;
        }
        return { ...one, ...changes };
      }),
    );
  }

  async function save() {
    setFailed(false);
    try {
      await setColors(projectKey, draft);
      onSaved(draft);
      onClose();
    } catch {
      setFailed(true);
    }
  }

  return (
    <Dialog
      open
      title="Colours of notes"
      description="For every board of this project. Give a colour a name to agree on what it stands for."
      onOpenChange={onClose}
      footer={<Button onClick={() => void save()}>Save</Button>}
    >
      <ul className="space-y-2">
        {draft.map(({ id, color, name }, index) => (
          <li key={id} className="flex items-center gap-2">
            <ColorPopover
              color={color}
              onChange={(next) => {
                change(id, { color: next });
              }}
              trigger={
                <button
                  type="button"
                  aria-label={`Colour ${String(index + 1)}: ${color}`}
                  className="size-11 shrink-0 cursor-pointer rounded-lg border border-border"
                  style={{ backgroundColor: color }}
                />
              }
            />
            <Input
              aria-label={`Name of colour ${String(index + 1)}`}
              placeholder="Such as Idea or Question"
              maxLength={40}
              value={name}
              onChange={(event) => {
                change(id, { name: event.target.value });
              }}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove colour ${String(index + 1)}`}
              disabled={draft.length === 1}
              onClick={() => {
                setDraft(draft.filter((one) => one.id !== id));
              }}
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
      {draft.length < STICKY_COLORS_MAX && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            setDraft([...draft, { id: crypto.randomUUID(), color: "#ffffff", name: "" }]);
          }}
        >
          <Plus />
          Add a colour
        </Button>
      )}
      {failed && <Alert>Something went wrong. Try again.</Alert>}
    </Dialog>
  );
}
