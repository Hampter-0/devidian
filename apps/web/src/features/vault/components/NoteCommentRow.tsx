import type { NoteComment, Person } from "@devidian/shared";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { PersonName } from "../../../components/ui/PersonName.js";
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
  // What its menu has instead of changing and deleting.
  menu?: DropdownMenuItem[];
  // Puts the button to change it next to its name.
  quick?: boolean;
}

export function NoteCommentRow(props: NoteCommentRowProps) {
  const { comment, people, state, menu, quick = menu !== undefined } = props;
  const [editing, setEditing] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const linked = isLinkedComment(comment.id);

  useEffect(() => {
    if (linked) {
      row.current?.scrollIntoView({ block: "center" });
    }
  }, [linked]);

  const name = comment.author?.name ?? "Someone";
  const items: DropdownMenuItem[] = [...(menu ?? [])];
  if (comment.canEdit && !quick) {
    items.push({
      label: "Edit",
      icon: <Pencil />,
      onSelect: () => {
        setEditing(true);
      },
    });
  }
  if (comment.canDelete && !menu) {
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
      className={cn(
        "group/comment flex gap-2",
        linked && "-mx-2 rounded bg-obsidian-500/15 px-2 py-1",
      )}
    >
      <Avatar name={name} src={comment.author?.image} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1 text-sm/5.5">
        <div className="flex min-h-6 items-center gap-1.5">
          <PersonName person={comment.author} className="font-bold" />
          <time dateTime={comment.createdAt} className="shrink-0 text-xs text-text-muted">
            {timeAgo(comment.createdAt)}
            {comment.editedAt && " (edited)"}
          </time>
          <span className="flex-1" />
          {quick && comment.canEdit && !editing && (
            <button
              type="button"
              className="cursor-pointer rounded px-1.5 text-xs text-text-muted group-hover/comment:opacity-100 hover:bg-border/70 hover:text-text focus-visible:opacity-100 pointer-fine:opacity-0"
              onClick={() => {
                setEditing(true);
              }}
            >
              Edit
            </button>
          )}
          {items.length > 0 && (
            <DropdownMenu
              align="end"
              items={items}
              trigger={
                <button
                  type="button"
                  aria-label={`Actions for the comment of ${name}`}
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-text-muted hover:bg-border/70 hover:text-text [&_svg]:size-4"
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
