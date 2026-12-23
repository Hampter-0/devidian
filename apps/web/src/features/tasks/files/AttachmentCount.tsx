import { Paperclip } from "lucide-react";

export function AttachmentCount({ count }: { count: number }) {
  if (count === 0) {
    return null;
  }
  let label = `${String(count)} attachments`;
  if (count === 1) {
    label = "1 attachment";
  }
  return (
    <span
      aria-label={label}
      title={label}
      className="flex shrink-0 items-center gap-1 px-1 text-xs text-text-muted tabular-nums"
    >
      {count}
      <Paperclip className="size-3.5" />
    </span>
  );
}
