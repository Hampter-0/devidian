import { Button } from "../../../components/ui/Button.js";
import type { SaveState } from "../note-saver.js";

interface SaveStatusProps {
  state: SaveState;
  onRetry: () => void;
}

export function SaveStatus({ state, onRetry }: SaveStatusProps) {
  if (state === "failed") {
    return (
      <span className="flex items-center gap-1 text-xs text-danger">
        Not saved
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onRetry}>
          Try again
        </Button>
      </span>
    );
  }
  let text = "Saved";
  if (state === "unsaved") {
    text = "Saving…";
  }
  if (state === "changed") {
    text = "Not saved";
  }
  return (
    <span role="status" className="text-xs whitespace-nowrap text-text-muted">
      {text}
    </span>
  );
}
