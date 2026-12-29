import type { PullPage } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Badge } from "../../../components/ui/Badge.js";
import { ChecksIcon } from "../../../components/ui/code/ChecksIcon.js";
import { PullIcon } from "../../../components/ui/code/PullIcon.js";
import { REVIEWS } from "../../../components/ui/code/reviews.js";
import { TaskRefs } from "../../../components/ui/code/TaskRefs.js";
import { timeAgo } from "../../../lib/time-ago.js";

const HOSTS = { github: "GitHub", gitlab: "GitLab" };

export function PullHeader({ page, projectKey }: { page: PullPage; projectKey: string }) {
  const { pull, repository } = page;
  const { number, title, state, url, branch, target, author, checks, review, tasks } = pull;
  const isOpen = state === "open" || state === "draft";
  return (
    <header className="space-y-2">
      <Link
        to="/projects/$key/code"
        params={{ key: projectKey }}
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Code
      </Link>
      <div className="flex items-start gap-3">
        <PullIcon state={state} />
        <h2 className="min-w-0 flex-1 text-lg/6 font-semibold break-words">
          {title} <span className="font-normal text-text-muted">#{number}</span>
        </h2>
        <ChecksIcon checks={checks} />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-text-muted">
        <span>
          {repository.path}
          {author && ` · ${author.name}`} · {timeAgo(pull.updatedAt)}
        </span>
        <span className="min-w-0 font-mono text-xs break-all">
          {branch} <span aria-label="into">→</span> {target}
        </span>
        <TaskRefs refs={tasks} />
        {isOpen && review && <Badge tone={REVIEWS[review].tone}>{REVIEWS[review].label}</Badge>}
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 hover:text-text"
        >
          Open on {HOSTS[repository.provider]}
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      </div>
    </header>
  );
}
