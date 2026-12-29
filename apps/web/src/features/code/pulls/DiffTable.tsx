import { parsePatch, type PatchLine, type PullThread } from "@devidian/shared";
import { useMemo, useState } from "react";
import { CommentForm } from "./CommentForm.js";
import { anchorOf, DiffRow } from "./DiffRow.js";
import { DraftComment } from "./DraftComment.js";
import { ThreadView } from "./ThreadView.js";
import type { DraftReview } from "./use-draft-review.js";

interface DiffTableProps {
  path: string;
  patch: string;
  threads: PullThread[];
  review: DraftReview;
}

type Place = Pick<PullThread, "side" | "line">;

// A line that stayed the same can be named by either of its numbers.
function isAt({ side, line }: Place, { oldLine, newLine }: PatchLine) {
  if (side === "old") {
    return line !== null && line === oldLine;
  }
  return line !== null && line === newLine;
}

export function DiffTable({ path, patch, threads, review }: DiffTableProps) {
  const lines = useMemo(() => parsePatch(patch), [patch]);
  const [writing, setWriting] = useState<Place>();

  function talkAt(line: PatchLine) {
    const here = threads.filter((thread) => isAt(thread, line));
    const drafts = review.comments.filter((one) => one.path === path && isAt(one, line));
    const anchor = anchorOf(line);
    const isWriting = writing !== undefined && isAt(writing, line);
    if (!anchor || here.length + drafts.length + Number(isWriting) === 0) {
      return undefined;
    }
    return (
      <>
        {here.map((thread) => (
          <ThreadView key={thread.id} thread={thread} />
        ))}
        {drafts.map((comment, index) => (
          <DraftComment
            key={index}
            body={comment.body}
            onRemove={() => {
              review.remove(comment);
            }}
          />
        ))}
        {isWriting && (
          <CommentForm
            label="Comment on this line"
            action="Add to review"
            autoFocus
            onSend={(body) => {
              review.add({ path, ...anchor, body });
              setWriting(undefined);
              return Promise.resolve();
            }}
            onCancel={() => {
              setWriting(undefined);
            }}
          />
        )}
      </>
    );
  }

  return (
    <table className="w-full border-collapse font-mono text-xs/5">
      <tbody>
        {lines.map((line, index) => (
          <DiffRow
            key={index}
            line={line}
            onComment={(side, at) => {
              setWriting({ side, line: at });
            }}
          >
            {talkAt(line)}
          </DiffRow>
        ))}
      </tbody>
    </table>
  );
}
