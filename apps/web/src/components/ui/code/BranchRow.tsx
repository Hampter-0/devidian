import type { RepoBranch } from "@devidian/shared";
import { GitBranch } from "lucide-react";
import { timeAgo } from "../../../lib/time-ago.js";
import { ChecksIcon } from "./ChecksIcon.js";
import { TaskRefs } from "./TaskRefs.js";

interface BranchRowProps {
  branch: RepoBranch;
  // Only when there are several to tell apart.
  repository?: string;
  hidesTasks?: boolean;
}

export function BranchRow({ branch, repository, hidesTasks = false }: BranchRowProps) {
  const { name, url, title, author, committedAt, checks, tasks } = branch;
  const details = [repository, title, author, timeAgo(committedAt)].filter(Boolean).join(" · ");
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <GitBranch aria-hidden className="mt-0.5 size-4 shrink-0 text-text-muted" />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 font-medium break-all hover:underline"
          >
            {name}
          </a>
          {!hidesTasks && <TaskRefs refs={tasks} />}
        </div>
        <p className="truncate text-text-muted">{details}</p>
      </div>
      <ChecksIcon checks={checks} />
    </li>
  );
}
