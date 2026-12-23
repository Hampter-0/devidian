import { RotateCw, X } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { Button } from "../Button.js";
import { FileIcon } from "./FileIcon.js";

interface UploadCardProps {
  name: string;
  // From 0 to 1.
  progress: number;
  error?: string;
  onCancel: () => void;
  onRetry?: () => void;
  className?: string;
}

// A file on its way to the server, or one that didn't make it.
export function UploadCard(props: UploadCardProps) {
  const { name, progress, error, onCancel, onRetry, className } = props;
  const percent = Math.round(progress * 100);
  return (
    <li
      className={cn(
        "flex h-17 w-59 max-w-full items-center gap-2.5 rounded-lg border border-border bg-panel px-3",
        error && "border-danger/50",
        className,
      )}
    >
      <FileIcon name={name} className="opacity-60" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{name}</p>
        {error && (
          <p role="alert" title={error} className="truncate text-xs text-danger">
            {error}
          </p>
        )}
        {!error && (
          <div
            role="progressbar"
            aria-label={`Uploading ${name}`}
            aria-valuenow={percent}
            className="mt-2 h-1 overflow-hidden rounded-full bg-border"
          >
            <div className="h-full bg-obsidian-500" style={{ width: `${String(percent)}%` }} />
          </div>
        )}
      </div>
      {error && onRetry && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Try ${name} again`}
          title="Try again"
          className="-mr-1.5 size-7"
          onClick={onRetry}
        >
          <RotateCw />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Cancel ${name}`}
        className="-mr-1.5 size-7"
        onClick={onCancel}
      >
        <X />
      </Button>
    </li>
  );
}
