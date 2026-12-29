import type { RepoChecks } from "@devidian/shared";
import { CircleCheck, CircleDashed, CircleX } from "lucide-react";
import { cn } from "../../../lib/cn.js";

const ICONS = { passed: CircleCheck, failed: CircleX, running: CircleDashed };
const LABELS = { passed: "Checks passed", failed: "Checks failed", running: "Checks are running" };
const COLORS = { passed: "text-success", failed: "text-danger", running: "text-warning" };

// How the tests and builds of a branch went; nothing when it has none.
export function ChecksIcon({ checks }: { checks: RepoChecks | null }) {
  if (!checks) {
    return null;
  }
  const Icon = ICONS[checks];
  return (
    <span title={LABELS[checks]} className={cn("relative shrink-0", COLORS[checks])}>
      <Icon aria-hidden className="size-4" />
      <span className="sr-only">{LABELS[checks]}</span>
    </span>
  );
}
