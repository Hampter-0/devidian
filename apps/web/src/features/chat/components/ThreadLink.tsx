import type { ChatMessage } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { useChat } from "../chat-context.js";

function countLabel(count: number) {
  if (count === 1) {
    return "1 reply";
  }
  return `${String(count)} replies`;
}

// Opens the replies to a message.
export function ThreadLink({ message }: { message: ChatMessage }) {
  const { openThread } = useChat();
  const { count, lastAt, people } = message.replies;
  if (count === 0) {
    return null;
  }
  return (
    <button
      type="button"
      onClick={() => {
        openThread(message.id);
      }}
      className="group/thread mt-1 -ml-1 flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-transparent px-1 text-xs hover:border-border hover:bg-panel"
    >
      <span aria-hidden className="flex -space-x-1.5">
        {people.map(({ id, name, image }) => (
          <Avatar key={id} name={name} src={image} size="sm" className="ring-2 ring-bg" />
        ))}
      </span>
      <span className="font-medium text-obsidian-300 group-hover/thread:underline">
        {countLabel(count)}
      </span>
      {lastAt && <span className="text-text-muted">{timeAgo(lastAt)}</span>}
    </button>
  );
}
