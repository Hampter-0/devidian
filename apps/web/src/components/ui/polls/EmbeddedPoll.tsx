import type { Poll } from "@devidian/shared";
import { Trash2 } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { ApiError } from "../../../lib/api.js";
import { watchTogether } from "../../../lib/live/watch-together.js";
import { Button } from "../Button.js";
import { PollCard } from "./PollCard.js";
import { getPoll } from "./polls.api.js";

interface EmbeddedPollProps {
  id: string;
  // Left out for a text that is only read.
  onRemove?: (() => void) | undefined;
}

// A poll in the text of a note.
export function EmbeddedPoll({ id, onRemove }: EmbeddedPollProps) {
  const [poll, setPoll] = useState<Poll>();
  const [message, setMessage] = useState("Loading…");
  const noteId = poll?.noteId;

  const load = useEffectEvent(async () => {
    try {
      setPoll(await getPoll(id));
    } catch (error) {
      setMessage("Could not load this poll.");
      if (error instanceof ApiError && error.status === 404) {
        setPoll(undefined);
        setMessage("This poll is gone, or you can't see it.");
      }
    }
  });

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [id]);

  useEffect(() => {
    if (!noteId) {
      return undefined;
    }
    return watchTogether(`note:${noteId}`, () => void load());
  }, [noteId]);

  return (
    <div data-embed-inside className="my-1">
      {poll && <PollCard poll={poll} onChanged={setPoll} {...(onRemove && { onRemove })} />}
      {!poll && (
        <p className="flex w-full max-w-lg items-center justify-between rounded-xl border border-border bg-panel px-4 py-3 text-sm text-text-muted">
          {message}
          {onRemove && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Remove poll from this note"
              onClick={onRemove}
            >
              <Trash2 />
            </Button>
          )}
        </p>
      )}
    </div>
  );
}
