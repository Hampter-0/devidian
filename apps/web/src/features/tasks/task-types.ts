import { taskRef, type Task } from "@devidian/shared";

export const TASK_TYPE_LABELS: [Task["type"], string][] = [
  ["task", "Task"],
  ["milestone", "Milestone"],
  ["approval", "Approval"],
];

export const APPROVAL_LABELS: Record<Task["approval"], string> = {
  pending: "Pending",
  approved: "Approved",
  changes_requested: "Changes requested",
  rejected: "Rejected",
};

// The task on a page of its own; it keeps working when the task moves to another project.
export function taskUrl(task: Task) {
  return `${window.location.origin}/tasks/${taskRef(task.projectKey, task.number)}`;
}
