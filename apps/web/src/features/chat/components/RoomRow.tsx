import type { ChatRoom } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { BellOff } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { RoomIcon } from "./RoomIcon.js";

function unreadLabel(unread: number) {
  if (unread > 99) {
    return "99+";
  }
  return String(unread);
}

export function RoomRow({ room, userId }: { room: ChatRoom; userId: string }) {
  const { name, unread, muted } = room;
  const isNew = unread > 0 && !muted;
  let label = name;
  if (unread > 0) {
    label = `${name}, ${String(unread)} unread`;
  }
  return (
    <Link
      to="/chat/$roomId"
      params={{ roomId: room.id }}
      aria-label={label}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm text-text-muted hover:bg-white/5 hover:text-text data-[status=active]:bg-white/8 data-[status=active]:text-text",
        isNew && "font-semibold text-text",
        muted && "opacity-60",
      )}
    >
      <span className="flex w-5 shrink-0 justify-center">
        <RoomIcon room={room} userId={userId} />
      </span>
      <span className="truncate">{name}</span>
      {muted && <BellOff aria-label="Muted" className="ml-auto size-3.5 shrink-0" />}
      {isNew && (
        <span className="ml-auto rounded-full bg-obsidian-500 px-1.5 text-xs/5 font-medium text-on-accent tabular-nums">
          {unreadLabel(unread)}
        </span>
      )}
    </Link>
  );
}
