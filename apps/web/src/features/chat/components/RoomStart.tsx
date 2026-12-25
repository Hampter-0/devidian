import type { ChatRoom } from "@devidian/shared";

function introduction({ kind, name }: ChatRoom) {
  if (kind === "project") {
    return `The channel of ${name}. Everyone in the project can read along and write.`;
  }
  if (kind === "team") {
    return `The channel of ${name}. Everyone in the team can read along and write.`;
  }
  return `Only you and ${name} can see what is said here.`;
}

// Above the very first message.
export function RoomStart({ room }: { room: ChatRoom }) {
  return (
    <div className="px-4 pt-8 pb-2 md:px-6">
      <h2 className="text-lg font-semibold">{room.name}</h2>
      <p className="text-sm text-text-muted">{introduction(room)}</p>
    </div>
  );
}
