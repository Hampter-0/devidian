import type { RepoPull } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { timeAgo } from "../../../lib/time-ago.js";
import { Badge } from "../Badge.js";
import { ChecksIcon } from "./ChecksIcon.js";
import { PullIcon } from "./PullIcon.js";
import { REVIEWS } from "./reviews.js";
import { TaskRefs } from "./TaskRefs.js";

interface PullRowProps {
  pull: RepoPull;
  projectKey: string;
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
  return parts.join(" - ");
}

export function PullRow({ pull, projectKey, repository, hidesTasks = false }: PullRowProps) {
  const { number, title, url, state, branch, target, checks, review, tasks } = pull;
  const isOpen = state === "open" || state === "draft";
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <PullIcon state={state} />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link
            to="/projects/$key/code/$repositoryId/$number"
            params={{ key: projectKey, repositoryId: pull.repositoryId, number: number.toString() }}
            className="min-w-0 font-medium break-words hover:underline"
          >
            {title}
          </Link>
          {!hidesTasks && <TaskRefs refs={tasks} />}
          {isOpen && review && <Badge tone={REVIEWS[review].tone}>{REVIEWS[review].label}</Badge>}
        </div>
        <p className="truncate text-text-muted">{detailsOf(pull, repository)}</p>
        <p className="truncate text-xs text-text-muted" title={`${branch} into ${target}`}>
          {branch} <span aria-label="into">→</span> {target}
        </p>
      </div>
      <ChecksIcon checks={checks} />
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${title} where it is`}
        title="Open where it is"
        className="shrink-0 text-text-muted hover:text-text"
      >
        <ExternalLink aria-hidden className="size-4" />
      </a>
    </li>
  );
}
