import { CloudAlert, CloudCheck, LoaderCircle } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import type { SaveState } from "../note-saver.js";

interface SaveStatusProps {
  state: SaveState;
  onRetry: () => void;
}

export function SaveStatus({ state, onRetry }: SaveStatusProps) {
  if (state === "failed") {
    return (
      <span className="flex items-center gap-1 text-xs whitespace-nowrap text-danger">
        <CloudAlert className="size-4" />
        Not saved
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onRetry}>
          Try again
        </Button>
      </span>
    );
  }
  let text = "Saved";
  let icon = <CloudCheck className="size-4" />;
  if (state === "unsaved") {
    text = "Saving…";
    icon = <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />;
  }
  if (state === "changed") {
    text = "Not saved";
    icon = <CloudAlert className="size-4 text-danger" />;
  }
  return (
    <span
      role="status"
      title={text}
      className="grid size-8 shrink-0 place-items-center text-text-muted"
    >
      {icon}
      <span className="sr-only">{text}</span>
    </span>
  );
}
