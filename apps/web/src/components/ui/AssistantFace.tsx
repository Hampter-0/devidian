import type { LiveVisitor } from "@devidian/shared";
import { Bot } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { follow } from "../../lib/live/attention.js";
import { useFollowed } from "../../lib/live/use-watched-assistant.js";

interface AssistantFaceProps {
  id: string;
  assistant: NonNullable<LiveVisitor["assistant"]>;
  // Whose token it works with.
  owner: string;
}

// An AI assistant that is doing something here, with a ring that glows while it does. A click
// goes along with it.
export function AssistantFace({ id, assistant, owner }: AssistantFaceProps) {
  const followed = useFollowed() === id;
  const { name, logo } = assistant;
  let title = `${name} is working for ${owner} - click to follow`;
  if (followed) {
    title = `Following ${name} - click anywhere to stop`;
  }
  return (
    <button
      type="button"
      aria-label={`Follow ${name}, working for ${owner}`}
      aria-pressed={followed}
      title={title}
      onClick={() => {
        follow(id);
      }}
      className="relative flex size-6 cursor-pointer items-center justify-center rounded-full bg-panel-raised outline-none focus-visible:ring-2 focus-visible:ring-text"
    >
      <span
        aria-hidden
        className={cn(
          "absolute -inset-0.5 rounded-full border-2 border-obsidian-500",
          followed && "border-obsidian-300",
          !followed && "animate-pulse motion-reduce:animate-none",
        )}
      />
      {logo && <img src={`/logos/${logo}.svg`} alt="" className="size-3.5 object-contain" />}
      {!logo && <Bot className="size-3.5 text-obsidian-300" />}
    </button>
  );
}
