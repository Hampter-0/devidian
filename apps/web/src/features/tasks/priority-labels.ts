import type { TaskPriority } from "@devidian/shared";

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  none: "No priority",
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function estimateLabel(estimate: number) {
  if (estimate === 1) {
    return "1 point";
  }
  return `${String(estimate)} points`;
}
