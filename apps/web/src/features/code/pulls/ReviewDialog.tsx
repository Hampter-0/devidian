import type { PullDetails, ReviewPullInput } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { formValues } from "../../../lib/form.js";
import { useOpenPull } from "./pull-context.js";
import { reviewPull } from "./pulls.api.js";
import type { DraftReview } from "./use-draft-review.js";

type Verdict = ReviewPullInput["verdict"];

interface ReviewDialogProps {
  details: PullDetails;
  review: DraftReview;
  onClose: () => void;
}

function verdictsFor({ canApprove, canRequestChanges }: PullDetails) {
  const verdicts: { value: Verdict; label: string }[] = [];
  if (canApprove) {
    verdicts.push({ value: "approve", label: "Approve" });
  }
  if (canRequestChanges) {
    verdicts.push({ value: "request_changes", label: "Ask for changes" });
  }
  return [...verdicts, { value: "comment" as const, label: "Only comment" }];
}

export function ReviewDialog({ details, review, onClose }: ReviewDialogProps) {
  const { place, reload } = useOpenPull();
  const verdicts = verdictsFor(details);
  const [verdict, setVerdict] = useState<Verdict>(verdicts[0]?.value ?? "comment");
  const [problem, setProblem] = useState<string>();
  const { pending, failure, submit } = useSubmit(onClose);
  const count = review.comments.length;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = String(formValues(event.currentTarget).body).trim();
    if (verdict !== "approve" && body === "" && (count === 0 || verdict === "request_changes")) {
      setProblem("Write something first");
      return;
    }
    setProblem(undefined);
    await submit(async () => {
      const { headSha } = details;
      await reviewPull(place, { verdict, headSha, body, comments: review.comments });
      review.clear();
      await reload();
    });
  }

  return (
    <Dialog open onOpenChange={onClose} title="Finish your review">
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <Select
          label="What do you think?"
          options={verdicts}
          value={verdict}
          onChange={(event) => {
            setVerdict(event.currentTarget.value as Verdict);
          }}
        />
        <textarea
          name="body"
          aria-label="Comment"
          placeholder="Leave a comment"
          rows={4}
          className="block w-full resize-y rounded-lg border border-border bg-panel-raised px-3 py-2 text-sm placeholder:text-text-muted focus-visible:border-obsidian-500 focus-visible:ring-3 focus-visible:ring-obsidian-500/20 focus-visible:outline-none"
        />
        {count > 0 && (
          <p className="text-sm text-text-muted">Comments on lines that go with it: {count}</p>
        )}
        {(problem ?? failure) && <Alert>{problem ?? failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Send review
        </Button>
      </form>
    </Dialog>
  );
}
