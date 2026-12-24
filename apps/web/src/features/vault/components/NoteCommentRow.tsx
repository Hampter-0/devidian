import type { NoteComment, Person } from "@devidian/shared";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { cn } from "../../../lib/cn.js";
import { commentAnchor, isLinkedComment } from "../../../lib/comment-anchor.js";
import { timeAgo } from "../../../lib/time-ago.js";
import type { NoteCommentsState } from "../use-note-comments.js";
import { NoteCommentForm } from "./NoteCommentForm.js";

interface NoteCommentRowProps {
  comment: NoteComment;
  people: Person[];
  state: NoteCommentsState;
}

export function NoteCommentRow({ comment, people, state }: NoteCommentRowProps) {
  const [editing, setEditing] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const linked = isLinkedComment(comment.id);

  useEffect(() => {
    if (linked) {
      row.current?.scrollIntoView({ block: "center" });
    }
  }, [linked]);

  const name = comment.author?.name ?? "Someone";
  const items: DropdownMenuItem[] = [];
  if (comment.canEdit) {
    items.push({
      label: "Edit",
      icon: <Pencil />,
      onSelect: () => {
        setEditing(true);
      },
    });
  }
  if (comment.canDelete) {
    items.push({
      label: "Delete",
      icon: <Trash2 />,
      danger: true,
      onSelect: () => void state.remove(comment.id),
    });
  }
  return (
    <li
      ref={row}
      id={commentAnchor(comment.id)}
      className={cn("flex gap-2", linked && "-mx-2 rounded bg-obsidian-500/15 px-2 py-1")}
    >
      <Avatar name={name} src={comment.author?.image} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1 text-sm/5.5">
        <div className="flex min-h-6 items-center gap-1.5">
          <span className="truncate font-bold">{name}</span>
          <time dateTime={comment.createdAt} className="shrink-0 text-xs text-text-muted">
            {timeAgo(comment.createdAt)}
            {comment.editedAt && " (edited)"}
          </time>
          {items.length > 0 && (
            <DropdownMenu
              align="end"
              items={items}
              trigger={
                <button
                  type="button"
                  aria-label={`Actions for the comment of ${name}`}
                  className="ml-auto flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-text-muted hover:bg-border/70 hover:text-text [&_svg]:size-4"
                >
                  <MoreHorizontal />
                </button>
              }
            />
          )}
        </div>
        {!editing && <RichText text={comment.text} people={people} />}
        {editing && (
          <NoteCommentForm
            people={people}
            initial={comment.text}
            onSave={(text) => state.edit(comment.id, text)}
            onDone={() => {
              setEditing(false);
            }}
          />
        )}
      </div>
    </li>
  );
}
