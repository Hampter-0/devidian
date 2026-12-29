import { DEFAULT_ACCENT } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { ColorPopover } from "../../../components/ui/ColorPopover.js";
import { showToast } from "../../../components/ui/toasts.js";
import { reasonOf } from "../../../lib/api.js";
import { updateWorkspace } from "../workspace.api.js";

export function AccentForm({ accent }: { accent: string | null }) {
  const router = useRouter();
  const [color, setColor] = useState(accent ?? DEFAULT_ACCENT);
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function save(next: string) {
    setPending(true);
    setFailure(undefined);
    try {
      let saved: string | null = next;
      if (next === DEFAULT_ACCENT) {
        saved = null;
      }
      await updateWorkspace({ accent: saved });
      await router.invalidate();
      setColor(next);
      showToast("Accent colour saved");
    } catch (error) {
      setFailure(reasonOf(error));
    }
    setPending(false);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">Accent colour</p>
      <div className="flex flex-wrap items-center gap-3">
        <ColorPopover
          key={accent}
          color={color}
          onChange={setColor}
          trigger={
            <Button variant="secondary" aria-label="Accent colour">
              <span
                aria-hidden
                className="size-4 rounded-full border border-white/20"
                style={{ backgroundColor: color }}
              />
              <span className="font-mono uppercase">{color}</span>
            </Button>
          }
        />
        <Button
          disabled={pending || color === (accent ?? DEFAULT_ACCENT)}
          onClick={() => void save(color)}
        >
          Save colour
        </Button>
        {accent && (
          <Button variant="ghost" disabled={pending} onClick={() => void save(DEFAULT_ACCENT)}>
            Reset
          </Button>
        )}
      </div>
      <p className="text-sm text-text-muted">
        For buttons, links and what is selected, here and in emails. A colour that is hard to read
        gets a bit lighter or darker.
      </p>
      {failure && <Alert>{failure}</Alert>}
    </div>
  );
}
