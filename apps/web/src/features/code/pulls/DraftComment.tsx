import { Trash2 } from "lucide-react";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";

interface DraftCommentProps {
  body: string;
  onRemove: () => void;
}

export function DraftComment({ body, onRemove }: DraftCommentProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-panel p-3 font-sans text-sm">
      <div className="min-w-0 flex-1 space-y-2">
        <Badge tone="warning">Not sent yet</Badge>
        <RichText text={body} />
      </div>
      <Button variant="ghost" size="icon" aria-label="Remove comment" onClick={onRemove}>
        <Trash2 />
      </Button>
    </div>
  );
}
