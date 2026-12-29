import type { PullThread } from "@devidian/shared";
import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { reasonOf } from "../../../lib/api.js";
import { CommentForm } from "./CommentForm.js";
import { useOpenPull } from "./pull-context.js";
import { PullCommentView } from "./PullCommentView.js";
import { replyInThread, resolveThread } from "./pulls.api.js";

interface ThreadViewProps {
  thread: PullThread;
  // Away from its line it has to say where it belongs.
  showsPlace?: boolean;
}

function placeOf({ path, line }: PullThread) {
  if (line === null) {
    return path;
  }
  return `${path}:${line.toString()}`;
}

export function ThreadView({ thread, showsPlace = false }: ThreadViewProps) {
  const { id, resolved, line, canResolve, comments } = thread;
  const { place, reload } = useOpenPull();
  const [replying, setReplying] = useState(false);
  const [open, setOpen] = useState(!resolved);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      await resolveThread(place, id, !resolved);
      setOpen(resolved);
      await reload();
    } catch (error) {
      showProblem(reasonOf(error));
    }
    setBusy(false);
  }

  return (
    <section
      aria-label={`Comments on ${placeOf(thread)}`}
      className="space-y-3 rounded-lg border border-border bg-panel p-3 font-sans whitespace-normal"
    >
      {(showsPlace || resolved) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {showsPlace && <span className="min-w-0 font-mono break-all">{placeOf(thread)}</span>}
          {line === null && <Badge>Changed since</Badge>}
          {resolved && <Badge tone="success">Resolved</Badge>}
          {resolved && (
            <button
              type="button"
              aria-expanded={open}
              className="cursor-pointer font-medium text-text-muted hover:text-text"
              onClick={() => {
                setOpen(!open);
              }}
            >
              {open && "Hide"}
              {!open && "Show"}
            </button>
          )}
        </div>
      )}
      {open && (
        <>
          {comments.map((comment) => (
            <PullCommentView key={comment.id} comment={comment} />
          ))}
          {replying && (
            <CommentForm
              label="Reply"
              action="Reply"
              autoFocus
              onSend={async (body) => {
                await replyInThread(place, id, body);
                await reload();
                setReplying(false);
              }}
              onCancel={() => {
                setReplying(false);
              }}
            />
          )}
          {!replying && (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setReplying(true);
                }}
              >
                Reply
              </Button>
              {canResolve && !resolved && (
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => void toggle()}>
                  <Check />
                  Resolve
                </Button>
              )}
              {canResolve && resolved && (
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => void toggle()}>
                  <RotateCcw />
                  Open again
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
