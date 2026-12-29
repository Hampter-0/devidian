import type { PullDetails } from "@devidian/shared";
import { FileDiff } from "./FileDiff.js";
import type { DraftReview } from "./use-draft-review.js";

interface PullFilesProps {
  details: PullDetails;
  url: string;
  review: DraftReview;
}

export function PullFiles({ details, url, review }: PullFilesProps) {
  const { files, threads, hasMoreFiles } = details;
  return (
    <div className="space-y-4">
      {files.map((file) => (
        <FileDiff
          key={file.path}
          file={file}
          threads={threads.filter(({ path }) => path === file.path)}
          review={review}
        />
      ))}
      {hasMoreFiles && (
        <p className="text-sm text-text-muted">
          There are more files than fit here.{" "}
          <a href={url} target="_blank" rel="noreferrer" className="underline">
            See all of them
          </a>
        </p>
      )}
    </div>
  );
}
