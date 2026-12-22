import { X } from "lucide-react";
import type { ProjectInfo } from "../task-list-context.js";
import { ProjectSquare } from "./ProjectSquare.js";

interface RemovableProjectProps {
  project: ProjectInfo;
  onRemove: () => void;
}

export function RemovableProject({ project, onRemove }: RemovableProjectProps) {
  return (
    <span className="flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded bg-border px-1.5 text-xs">
      <ProjectSquare color={project.color} />
      <span className="truncate">{project.name}</span>
      <button
        type="button"
        aria-label={`Remove from ${project.name}`}
        onClick={onRemove}
        className="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full bg-text-muted/40 hover:bg-text-muted/70"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}
