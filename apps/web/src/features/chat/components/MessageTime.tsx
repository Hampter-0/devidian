import type { ChatMessage } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const full = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short" });

export function MessageTime({ message, className }: { message: ChatMessage; className?: string }) {
  const date = new Date(message.createdAt);
  return (
    <time
      dateTime={message.createdAt}
      title={full.format(date)}
      className={cn("shrink-0 text-xs text-text-muted tabular-nums", className)}
    >
      {time.format(date)}
    </time>
  );
}
