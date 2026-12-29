import type { PullComment, PullRemark } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { timeAgo } from "../../../lib/time-ago.js";

const DEEDS = {
  approved: "approved",
  changes_requested: "asked for changes",
  dismissed: "had a review that doesn't count anymore",
};

interface PullCommentViewProps {
  comment: PullComment;
  verdict?: PullRemark["verdict"];
}

export function PullCommentView({ comment, verdict = null }: PullCommentViewProps) {
  const { author, body, createdAt } = comment;
  const name = author?.name ?? "Someone who left";
  return (
    <article className="flex gap-3 font-sans">
      <Avatar name={name} src={author?.image} size="sm" />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <p className="text-text-muted">
          <span className="font-medium text-text">{name}</span> {verdict && DEEDS[verdict]}{" "}
          <time dateTime={createdAt}>{timeAgo(createdAt)}</time>
        </p>
        {body && <RichText text={body} />}
      </div>
    </article>
  );
}
