import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { reasonOf } from "../../../lib/api.js";

interface CommentFormProps {
  label: string;
  action: string;
  autoFocus?: boolean;
  onSend: (body: string) => Promise<void>;
  onCancel?: () => void;
}

export function CommentForm({ label, action, autoFocus, onSend, onCancel }: CommentFormProps) {
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFailure(undefined);
    try {
      await onSend(body.trim());
      setBody("");
    } catch (error) {
      setFailure(reasonOf(error));
    }
    setPending(false);
  }

  return (
    <form className="space-y-2 font-sans" onSubmit={(event) => void handleSubmit(event)}>
      <textarea
        aria-label={label}
        placeholder={label}
        value={body}
        rows={3}
        autoFocus={autoFocus}
        onChange={(event) => {
          setBody(event.currentTarget.value);
        }}
        className="block w-full resize-y rounded-lg border border-border bg-panel-raised px-3 py-2 text-sm placeholder:text-text-muted focus-visible:border-obsidian-500 focus-visible:ring-3 focus-visible:ring-obsidian-500/20 focus-visible:outline-none"
      />
      {failure && <Alert>{failure}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending || body.trim() === ""}>
          {action}
        </Button>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
