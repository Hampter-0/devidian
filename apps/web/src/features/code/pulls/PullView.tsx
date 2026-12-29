import type { PullPage } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { GitMerge, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { ConnectAccount } from "../../../components/ui/code/ConnectAccount.js";
import { Segments } from "../../../components/ui/Segments.js";
import { MergeDialog } from "./MergeDialog.js";
import { PullContext } from "./pull-context.js";
import { PullFiles } from "./PullFiles.js";
import { PullHeader } from "./PullHeader.js";
import type { PullPlace } from "./pulls.api.js";
import { PullTalk } from "./PullTalk.js";
import { ReviewDialog } from "./ReviewDialog.js";
import { useDraftReview } from "./use-draft-review.js";

type Tab = "talk" | "files";

interface PullViewProps {
  place: PullPlace;
  page: PullPage;
}

export function PullView({ place, page }: PullViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("talk");
  const [dialog, setDialog] = useState<"review" | "merge">();
  const review = useDraftReview(place);
  const { pull, details, repository } = page;
  const isOpen = pull.state === "open" || pull.state === "draft";

  async function reload() {
    await router.invalidate();
  }
  function close() {
    setDialog(undefined);
  }

  let reviewLabel = "Review";
  if (review.comments.length > 0) {
    reviewLabel = `Finish review (${review.comments.length.toString()})`;
  }
  return (
    <PullContext value={{ place, reload }}>
      <div className="max-w-6xl space-y-6 px-6 md:px-10">
        <PullHeader page={page} projectKey={place.projectKey} />
        {!details && (
          <Card className="max-w-2xl">
            <ConnectAccount
              repository={repository}
              purpose="see the changes, review them and merge"
              onDone={() => void reload()}
            />
          </Card>
        )}
        {details && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Segments
                label="Pull request"
                value={tab}
                options={[
                  { value: "talk", label: "Conversation" },
                  { value: "files", label: `Changes (${details.files.length.toString()})` },
                ]}
                onChange={setTab}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Refresh"
                onClick={() => void reload()}
              >
                <RefreshCw />
              </Button>
              {isOpen && (
                <div className="flex gap-2 sm:ml-auto">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setDialog("review");
                    }}
                  >
                    {reviewLabel}
                  </Button>
                  <Button
                    size="sm"
                    disabled={!details.merge.allowed}
                    onClick={() => {
                      setDialog("merge");
                    }}
                  >
                    <GitMerge />
                    Merge
                  </Button>
                </div>
              )}
            </div>
            {isOpen && details.merge.problem && (
              <p className="text-sm text-text-muted">
                It can&apos;t be merged now. {details.merge.problem}.
              </p>
            )}
            {tab === "talk" && <PullTalk details={details} />}
            {tab === "files" && <PullFiles details={details} url={pull.url} review={review} />}
            {dialog === "review" && (
              <ReviewDialog details={details} review={review} onClose={close} />
            )}
            {dialog === "merge" && <MergeDialog page={page} details={details} onClose={close} />}
          </>
        )}
      </div>
    </PullContext>
  );
}
