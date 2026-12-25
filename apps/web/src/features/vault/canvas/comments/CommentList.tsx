import type { Person } from "@devidian/shared";
import { X } from "lucide-react";
import { useState } from "react";
import { Segments } from "../../../../components/ui/Segments.js";
import { CanvasButton } from "../CanvasButton.js";
import { CommentListRow } from "./CommentListRow.js";
import type { CanvasCommentsState } from "./use-canvas-comments.js";

type Which = "open" | "resolved";

const WHICH: { value: Which; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
];

interface CommentListProps {
  comments: CanvasCommentsState;
  people: Person[];
}

// Everything people said on this canvas; picking one goes to it.
export function CommentList({ comments, people }: CommentListProps) {
  const [which, setWhich] = useState<Which>("open");
  const { threads, openId, show, setListing } = comments;
  const shown = threads.filter(({ first }) => first.resolved === (which === "resolved")).reverse();
  return (
    <section
      aria-label="Comments on the canvas"
      className="absolute inset-x-0 bottom-0 z-2 flex h-1/2 flex-col overflow-hidden border border-border bg-panel shadow-xl shadow-black/40 sm:inset-x-auto sm:top-16 sm:right-3 sm:bottom-3 sm:h-auto sm:w-72 sm:rounded-lg"
    >
      <header className="flex items-center gap-2 border-b border-border py-1.5 pr-1 pl-3">
        <Segments label="Which comments" value={which} options={WHICH} onChange={setWhich} />
        <CanvasButton
          label="Close the comments"
          className="ml-auto"
          onClick={() => {
            setListing(false);
          }}
        >
          <X />
        </CanvasButton>
      </header>
      {shown.length === 0 && (
        <p className="p-4 text-sm text-text-muted">
          {which === "open" && "Nobody said anything here yet."}
          {which === "resolved" && "Nothing is resolved yet."}
        </p>
      )}
      <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {shown.map((thread) => (
          <CommentListRow
            key={thread.first.id}
            thread={thread}
            people={people}
            open={thread.first.id === openId}
            onPick={() => {
              show(thread);
            }}
          />
        ))}
      </ul>
    </section>
  );
}
