import type { PullDetails } from "@devidian/shared";
import { Card } from "../../../components/ui/Card.js";
import { RichText } from "../../../components/ui/rich-text/RichText.js";
import { CommentForm } from "./CommentForm.js";
import { useOpenPull } from "./pull-context.js";
import { PullChecks } from "./PullChecks.js";
import { PullCommentView } from "./PullCommentView.js";
import { commentOnPull } from "./pulls.api.js";
import { ThreadView } from "./ThreadView.js";

export function PullTalk({ details }: { details: PullDetails }) {
  const { place, reload } = useOpenPull();
  const { body, remarks, threads, checks } = details;
  return (
    <div className="max-w-4xl space-y-6">
      <Card className="text-sm">
        {body && <RichText text={body} />}
        {!body && <p className="text-text-muted">There is no description.</p>}
      </Card>
      <PullChecks checks={checks} />
      {remarks.map((remark) => (
        <PullCommentView key={remark.id} comment={remark} verdict={remark.verdict} />
      ))}
      {threads.map((thread) => (
        <ThreadView key={thread.id} thread={thread} showsPlace />
      ))}
      <CommentForm
        label="Leave a comment"
        action="Comment"
        onSend={async (text) => {
          await commentOnPull(place, text);
          await reload();
        }}
      />
    </div>
  );
}
