import { Lock } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { textColorFor } from "../../lib/text-color.js";

const SIZES = {
  sm: "size-5 rounded-md text-[10px]",
  md: "size-7 rounded-md text-xs",
  lg: "size-8 rounded-lg text-sm",
};

interface ProjectIconProps {
  project: { name: string; color: string; isPrivate?: boolean };
  size?: keyof typeof SIZES;
  className?: string;
}

// A coloured square with the project's first letter; private projects get a small lock.
export function ProjectIcon({ project, size = "sm", className }: ProjectIconProps) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        aria-hidden="true"
        className={cn("flex items-center justify-center font-semibold", SIZES[size])}
        style={{ backgroundColor: project.color, color: textColorFor(project.color) }}
      >
        {project.name.slice(0, 1).toUpperCase()}
      </span>
      {project.isPrivate && (
        <Lock
          aria-label="Private"
          className="absolute -right-1 -bottom-1 size-2.5 rounded-sm bg-panel text-text-muted"
        />
      )}
    </span>
  );
}
