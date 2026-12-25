import type { ChatRoom } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, BellOff } from "lucide-react";
import { Popover } from "radix-ui";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { cn } from "../../../lib/cn.js";
import { RoomIcon } from "./RoomIcon.js";

interface RoomHeaderProps {
  room: ChatRoom;
  userId: string;
  // Off where something else says already what this is.
  named: boolean;
  onMute: (muted: boolean) => void;
}

const SHOWN = 4;

function PeopleButton({ people }: Pick<ChatRoom, "people">) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`${String(people.length)} people`}
          className="flex h-8 cursor-pointer items-center gap-2 rounded-lg px-1.5 text-xs text-text-muted hover:bg-white/5"
        >
          <span aria-hidden className="flex -space-x-1.5">
            {people.slice(0, SHOWN).map(({ id, name, image }) => (
              <Avatar key={id} name={name} src={image} size="sm" className="ring-2 ring-bg" />
            ))}
          </span>
          {people.length}
        </button>
      </Popover.Trigger>
      <PopoverPanel align="end" aria-label="People in this chat" className="w-60 p-1.5">
        <ul>
          {people.map(({ id, name, image }) => (
            <li key={id} className="flex h-9 items-center gap-2 px-2 text-sm">
              <Avatar name={name} src={image} size="sm" />
              <span className="truncate">{name}</span>
            </li>
          ))}
        </ul>
      </PopoverPanel>
    </Popover.Root>
  );
}

export function RoomHeader({ room, userId, named, onMute }: RoomHeaderProps) {
  const { muted } = room;
  let label = "Mute this chat";
  if (muted) {
    label = "Unmute this chat";
  }
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3 md:px-6">
      {named && (
        <>
          <Link
            to="/chat"
            search={{ list: true }}
            aria-label="All chats"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-white/5 md:hidden"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <RoomIcon room={room} userId={userId} />
          <h1 className="min-w-0 truncate text-sm font-semibold">
            {room.project && (
              <Link
                to="/projects/$key"
                params={{ key: room.project.key }}
                className="hover:underline"
              >
                {room.name}
              </Link>
            )}
            {!room.project && room.name}
          </h1>
        </>
      )}
      <span className="ml-auto" />
      <PeopleButton people={room.people} />
      <Button
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        className={cn("size-8", muted && "text-text-muted")}
        onClick={() => {
          onMute(!muted);
        }}
      >
        {muted && <BellOff />}
        {!muted && <Bell />}
      </Button>
    </header>
  );
}
