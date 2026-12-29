import type { PullReview, RepoPull } from "@devidian/shared";
import { timeAgo } from "../../../lib/time-ago.js";
import { Badge, type BadgeTone } from "../Badge.js";
import { ChecksIcon } from "./ChecksIcon.js";
import { PullIcon } from "./PullIcon.js";
import { TaskRefs } from "./TaskRefs.js";

const REVIEWS: Record<PullReview, { label: string; tone: BadgeTone }> = {
  approved: { label: "Approved", tone: "success" },
  changes_requested: { label: "Changes requested", tone: "danger" },
  needed: { label: "Needs review", tone: "warning" },
};

interface PullRowProps {
  pull: RepoPull;
  // Only when there are several to tell apart.
  repository?: string;
  hidesTasks?: boolean;
}

function detailsOf({ number, author, updatedAt }: RepoPull, repository: string | undefined) {
  const parts = [`${repository ?? ""}#${number.toString()}`];
  if (author) {
    parts.push(author.name);
  }
  parts.push(timeAgo(updatedAt));
  return parts.join(" · ");
}

export function PullRow({ pull, repository, hidesTasks = false }: PullRowProps) {
  const { title, url, state, branch, target, checks, review, tasks } = pull;
  const isOpen = state === "open" || state === "draft";
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <PullIcon state={state} />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 font-medium break-words hover:underline"
          >
            {title}
          </a>
          {!hidesTasks && <TaskRefs refs={tasks} />}
          {isOpen && review && <Badge tone={REVIEWS[review].tone}>{REVIEWS[review].label}</Badge>}
        </div>
        <p className="truncate text-text-muted">{detailsOf(pull, repository)}</p>
        <p className="truncate text-xs text-text-muted" title={`${branch} into ${target}`}>
          {branch} <span aria-label="into">→</span> {target}
        </p>
      </div>
      <ChecksIcon checks={checks} />
    </li>
  );
}
