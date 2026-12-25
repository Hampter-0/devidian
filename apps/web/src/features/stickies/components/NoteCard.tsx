import { taskRef } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import type { NodeProps } from "@xyflow/react";
import { CircleCheck } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { cn } from "../../../lib/cn.js";
import { textColorFor } from "../../../lib/text-color.js";
import { useBoardContext } from "../board/board-context.js";
import type { NoteNode } from "../board/board-nodes.js";
import { textSize, tiltOf } from "../board/note-places.js";
import { NoteText } from "./NoteText.js";
import { Paper } from "./Paper.js";
import { Typists } from "./Typists.js";

// A sticky note on the board.
export function NoteCard({ data: { note }, selected }: NodeProps<NoteNode>) {
  const { projectKey, board, typing, editing, onText, onTextDone } = useBoardContext();
  const { id, text, author, task } = note;
  const color = (board.colors.find((one) => one.id === note.color) ?? board.colors[0])?.color;
  const isEditing = editing === id;
  const size = textSize(text, board.handwriting);
  let tilt = tiltOf(id);
  if (isEditing) {
    tilt = 0;
  }
  return (
    <article
      aria-label={text || "Empty note"}
      className="size-full transition-transform duration-150"
      style={{ transform: `rotate(${String(tilt)}deg)` }}
    >
      <Typists people={typing.get(id)} />
      <Paper color={color ?? "#ffe27a"} selected={selected} />
      <div
        className="relative flex size-full flex-col p-3 pb-2"
        style={{ color: textColorFor(color ?? "#ffe27a") }}
      >
        <div className={cn("min-h-0 flex-1 overflow-hidden", board.handwriting && "font-hand")}>
          {isEditing && (
            <NoteText
              place={`sticky:${projectKey}:${id}`}
              text={text}
              size={size}
              onSave={(next) => {
                onText(id, next);
              }}
              onDone={(before, last, alone) => {
                onTextDone(id, before, last, alone);
              }}
            />
          )}
          {!isEditing && (
            <p
              style={{ fontSize: size }}
              className="h-full overflow-hidden leading-snug break-words whitespace-pre-wrap"
            >
              {text}
            </p>
          )}
        </div>
        <div className="flex h-5 items-center gap-1.5 pt-1 text-[11px]">
          {author && (
            <>
              <Avatar name={author.name} src={author.image} className="size-4 text-[7px]" />
              <span className="min-w-0 flex-1 truncate opacity-75">{author.name}</span>
            </>
          )}
          {task && (
            <Link
              to="/tasks/$ref"
              params={{ ref: taskRef(task.projectKey, task.number) }}
              title={task.title}
              className="nodrag nopan ml-auto flex shrink-0 items-center gap-0.5 rounded bg-black/15 px-1 font-medium tabular-nums hover:bg-black/25"
            >
              {task.completed && <CircleCheck aria-label="Completed" className="size-3" />}
              {taskRef(task.projectKey, task.number)}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
