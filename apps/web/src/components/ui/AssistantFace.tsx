import type { LiveVisitor } from "@devidian/shared";
import { Bot } from "lucide-react";

interface AssistantFaceProps {
  assistant: NonNullable<LiveVisitor["assistant"]>;
  // Whose token it works with.
  owner: string;
}

// An AI assistant that is doing something here, with a ring that glows while it does.
export function AssistantFace({ assistant, owner }: AssistantFaceProps) {
  const { name, logo } = assistant;
  const label = `${name} is working for ${owner}`;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="relative flex size-6 items-center justify-center rounded-full bg-panel-raised"
    >
      <span
        aria-hidden
        className="absolute -inset-0.5 animate-pulse rounded-full border-2 border-obsidian-500 motion-reduce:animate-none"
      />
      {logo && <img src={`/logos/${logo}.svg`} alt="" className="size-3.5 object-contain" />}
      {!logo && <Bot className="size-3.5 text-obsidian-300" />}
    </span>
  );
}
