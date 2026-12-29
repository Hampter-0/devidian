import type { PullState } from "@devidian/shared";
import {
  GitMerge,
  GitPullRequestArrow,
  GitPullRequestClosed,
  GitPullRequestDraft,
} from "lucide-react";
import { cn } from "../../../lib/cn.js";

const ICONS = {
  open: GitPullRequestArrow,
  draft: GitPullRequestDraft,
  merged: GitMerge,
  closed: GitPullRequestClosed,
};
const LABELS = { open: "Open", draft: "Draft", merged: "Merged", closed: "Closed" };
const COLORS = {
  open: "text-success",
  draft: "text-text-muted",
  merged: "text-obsidian-300",
  closed: "text-danger",
};

export function PullIcon({ state }: { state: PullState }) {
  const Icon = ICONS[state];
  return (
    <span title={LABELS[state]} className={cn("relative mt-0.5 shrink-0", COLORS[state])}>
      <Icon aria-hidden className="size-4" />
      <span className="sr-only">{LABELS[state]}</span>
    </span>
  );
}
