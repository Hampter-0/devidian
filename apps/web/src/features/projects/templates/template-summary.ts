import type { ProjectTemplate } from "@devidian/shared";

const NAMES: Record<keyof ProjectTemplate["counts"], string> = {
  sections: "section",
  labels: "label",
  fields: "field",
  tasks: "task",
  notes: "note",
  files: "file",
  meetings: "meeting",
};

// "4 sections · 1 task", without what it doesn't have.
export function templateSummary({ counts }: Pick<ProjectTemplate, "counts">) {
  const parts = Object.entries(NAMES).flatMap(([kind, name]) => {
    const count = counts[kind as keyof typeof NAMES];
    if (count === 0) {
      return [];
    }
    if (count === 1) {
      return [`1 ${name}`];
    }
    return [`${String(count)} ${name}s`];
  });
  return parts.join(" · ") || "Nothing in it yet";
}
