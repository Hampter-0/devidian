import type { TaskSticky } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { StickyNote } from "lucide-react";
import { useEffect, useState } from "react";
import { getTaskSticky } from "../task-extras.api.js";

// Leads back to the sticky note a task was made from.
export function StickyLink({ taskId }: { taskId: string }) {
  const [sticky, setSticky] = useState<TaskSticky | null>(null);

  useEffect(() => {
    let current = true;
    getTaskSticky(taskId)
      .then((found) => {
        if (current) {
          setSticky(found);
        }
      })
      .catch(() => {
        // The link just doesn't show then.
      });
    return () => {
      current = false;
    };
  }, [taskId]);

  if (!sticky) {
    return null;
  }
  return (
    <Link
      to="/projects/$key/stickies"
      params={{ key: sticky.projectKey }}
      search={{ board: sticky.boardId, note: sticky.noteId }}
      className="flex w-fit max-w-full items-center gap-1.5 text-xs text-text-muted hover:text-text"
    >
      <StickyNote aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">From a note on {sticky.boardName}</span>
    </Link>
  );
}
