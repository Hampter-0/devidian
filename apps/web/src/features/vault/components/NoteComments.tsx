import { allows, type Person, type ShareLevel } from "@devidian/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { useNoteComments } from "../use-note-comments.js";
import { NoteCommentForm } from "./NoteCommentForm.js";
import { NoteCommentRow } from "./NoteCommentRow.js";

interface NoteCommentsProps {
  base: string;
  noteId: string;
  level: ShareLevel;
  people: Person[];
}

export function NoteComments({ base, noteId, level, people }: NoteCommentsProps) {
  const state = useNoteComments(base, noteId);
  const { comments, failed } = state;
  return (
    <section aria-label="Comments" className="mt-8 border-t border-border pt-5">
      <h2 className="pb-3 text-sm font-medium">Comments</h2>
      {failed && (
        <div className="pb-3">
          <Alert>Something went wrong with the comments. Try again.</Alert>
        </div>
      )}
      {comments?.length === 0 && <p className="pb-3 text-sm text-text-muted">No comments yet.</p>}
      {comments && comments.length > 0 && (
        <ul className="space-y-4 pb-4">
          {comments.map((comment) => (
            <NoteCommentRow key={comment.id} comment={comment} people={people} state={state} />
          ))}
        </ul>
      )}
      {allows(level, "commenter") && <NoteCommentForm people={people} onSave={state.add} />}
    </section>
  );
}
