import { Check, RotateCcw, Trash2 } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Alert } from "../../../../components/ui/Alert.js";
import { Avatar } from "../../../../components/ui/Avatar.js";
import type { DropdownMenuItem } from "../../../../components/ui/DropdownMenu.js";
import { NoteCommentRow } from "../../components/NoteCommentRow.js";
import { ShortCommentForm } from "./ShortCommentForm.js";
import type { CommentThread } from "./threads.js";
import type { CanvasTalk } from "./use-canvas-comments.js";

interface ThreadCardProps {
  thread: CommentThread;
  talk: CanvasTalk;
  onClose: () => void;
}

// A comment on the canvas with what people answered.
export function ThreadCard({ thread, talk, onClose }: ThreadCardProps) {
  const { state, people, mayWrite, me } = talk;
  const { first, replies } = thread;
  const { id, resolved, canDelete } = first;
  const items: DropdownMenuItem[] = [];

  function resolve() {
    onClose();
    void state.resolve(id, true);
  }

  function remove() {
    onClose();
    void state.remove(id);
  }

  if (mayWrite && !resolved) {
    items.push({
      label: "Resolve thread",
      icon: <Check />,
      shortcut: "Alt R",
      onSelect: resolve,
    });
  }
  if (mayWrite && resolved) {
    items.push({
      label: "Open again",
      icon: <RotateCcw />,
      shortcut: "Alt R",
      onSelect: () => void state.resolve(id, false),
    });
  }
  if (canDelete) {
    items.push({
      label: "Delete thread",
      icon: <Trash2 />,
      shortcut: "Alt D",
      danger: true,
      onSelect: remove,
    });
  }

  function handleKey(event: KeyboardEvent) {
    const wanted = { KeyR: "Alt R", KeyD: "Alt D" }[event.code];
    const item = items.find(({ shortcut }) => shortcut === wanted);
    if (event.altKey && !event.ctrlKey && item) {
      event.preventDefault();
      item.onSelect?.();
    }
  }

  return (
    <div className="flex flex-col gap-3" onKeyDown={handleKey}>
      <ul className="space-y-3">
        <NoteCommentRow comment={first} people={people} state={state} menu={items} />
        {replies.map((comment) => (
          <NoteCommentRow key={comment.id} comment={comment} people={people} state={state} quick />
        ))}
      </ul>
      {state.failed && <Alert>Something went wrong with the comments. Try again.</Alert>}
      {mayWrite && !resolved && (
        <div className="flex items-start gap-2">
          <Avatar name={me.name} src={me.image} size="sm" className="mt-1.5" />
          <ShortCommentForm
            label="Reply"
            hint="Reply. @ to mention"
            people={people}
            onSave={(text) => state.reply(id, text)}
          />
        </div>
      )}
    </div>
  );
}
