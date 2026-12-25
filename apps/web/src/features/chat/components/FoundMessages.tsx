import type { ChatMessage, ChatRoom } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { parseMarkdown, plainText } from "../../../components/ui/rich-text/markdown.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { searchMessages } from "../chat.api.js";
import { messagePlace } from "../message-url.js";

const PAUSE = 250;

interface Found {
  query: string;
  // Undefined when it failed.
  messages: ChatMessage[] | undefined;
}

function excerptOf({ text, files }: ChatMessage) {
  const words = plainText(parseMarkdown(text)).trim();
  return words || files.map(({ name }) => name).join(", ");
}

function FoundMessage({ message, room }: { message: ChatMessage; room: ChatRoom | undefined }) {
  return (
    <Link
      to="/chat/$roomId"
      params={{ roomId: message.roomId }}
      search={messagePlace(message)}
      activeOptions={{ includeSearch: true }}
      className="block rounded-lg px-2 py-2 hover:bg-white/5 data-[status=active]:bg-white/8"
    >
      <span className="flex items-baseline gap-2 text-xs text-text-muted">
        <span className="truncate">{room?.name}</span>
        <span className="ml-auto shrink-0">{timeAgo(message.createdAt)}</span>
      </span>
      <span className="block truncate text-sm font-medium">
        {message.author?.name ?? "Someone who left"}
      </span>
      <span className="line-clamp-2 text-sm text-text-muted">{excerptOf(message)}</span>
    </Link>
  );
}

export function FoundMessages({ query, rooms }: { query: string; rooms: ChatRoom[] }) {
  const [found, setFound] = useState<Found>();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      searchMessages(query)
        .catch(() => undefined)
        .then((messages) => {
          if (active) {
            setFound({ query, messages });
          }
        })
        .catch(() => undefined);
    }, PAUSE);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  if (!found) {
    return null;
  }
  if (!found.messages) {
    return <p className="px-2 text-sm text-text-muted">Could not search. Try again.</p>;
  }
  if (found.messages.length === 0 && found.query === query) {
    return <p className="px-2 text-sm text-text-muted">No messages found.</p>;
  }
  return (
    <ul aria-label="Found messages">
      {found.messages.map((message) => (
        <li key={message.id}>
          <FoundMessage message={message} room={rooms.find(({ id }) => id === message.roomId)} />
        </li>
      ))}
    </ul>
  );
}
