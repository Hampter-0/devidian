import type { ChatRoom } from "@devidian/shared";
import { UsersRound } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";

// What a chat is recognised by: the project, the team, or who is in it.
export function RoomIcon({ room, userId }: { room: ChatRoom; userId: string }) {
  if (room.project) {
    return <ProjectIcon project={{ name: room.name, color: room.project.color }} />;
  }
  const others = room.people.filter(({ id }) => id !== userId);
  const [only] = others;
  if (room.kind === "direct" && only && others.length === 1) {
    return <Avatar name={only.name} src={only.image} className="size-5 text-[9px]" />;
  }
  if (room.kind === "direct") {
    return (
      <span className="flex size-5 items-center justify-center rounded-full bg-border text-[10px] font-semibold tabular-nums">
        {others.length}
      </span>
    );
  }
  return <UsersRound className="size-4 text-text-muted" />;
}
