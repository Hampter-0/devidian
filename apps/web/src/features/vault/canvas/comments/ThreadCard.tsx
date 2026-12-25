import { Check, RotateCcw } from "lucide-react";
import { Alert } from "../../../../components/ui/Alert.js";
import { Button } from "../../../../components/ui/Button.js";
import { NoteCommentForm } from "../../components/NoteCommentForm.js";
import { NoteCommentRow } from "../../components/NoteCommentRow.js";
import { allOf, type CommentThread } from "./threads.js";
import type { CanvasTalk } from "./use-canvas-comments.js";

interface ThreadCardProps {
  thread: CommentThread;
  talk: CanvasTalk;
  onClose: () => void;
}

// A comment on the canvas with what people answered.
export function ThreadCard({ thread, talk, onClose }: ThreadCardProps) {
  const { state, people, mayWrite } = talk;
  const { id, resolved } = thread.first;
  return (
    <div className="flex flex-col gap-3">
      <ul className="space-y-3">
        {allOf(thread).map((comment) => (
          <NoteCommentRow key={comment.id} comment={comment} people={people} state={state} />
        ))}
      </ul>
      {state.failed && <Alert>Something went wrong with the comments. Try again.</Alert>}
      {mayWrite && !resolved && (
        <NoteCommentForm reply people={people} onSave={(text) => state.reply(id, text)} />
      )}
      {mayWrite && !resolved && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            onClose();
            void state.resolve(id, true);
          }}
        >
          <Check /> Resolve
        </Button>
      )}
      {mayWrite && resolved && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => void state.resolve(id, false)}
        >
          <RotateCcw /> Open again
        </Button>
      )}
    </div>
  );
}
