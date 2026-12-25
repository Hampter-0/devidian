import type { ChatRoom, ChatRoomKind, Person } from "@devidian/shared";
import { Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Input } from "../../../components/ui/Input.js";
import { FoundMessages } from "./FoundMessages.js";
import { NewChatDialog } from "./NewChatDialog.js";
import { RoomRow } from "./RoomRow.js";

interface RoomListProps {
  rooms: ChatRoom[];
  userId: string;
  // Who you can start a chat with.
  people: Person[];
  onStarted: (roomId: string) => void;
}

const newestFirst = (one: ChatRoom, other: ChatRoom) =>
  (other.lastMessageAt ?? "9").localeCompare(one.lastMessageAt ?? "9");

interface GroupProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

function Group({ title, action, children }: GroupProps) {
  return (
    <section aria-label={title} className="pb-4">
      <div className="flex h-8 items-center justify-between px-2">
        <h2 className="text-xs font-medium text-text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// Every chat you are in, and a search through all of them.
export function RoomList({ rooms, userId, people, onStarted }: RoomListProps) {
  const [query, setQuery] = useState("");
  const of = (kind: ChatRoomKind) => rooms.filter((room) => room.kind === kind);
  const rows = (list: ChatRoom[]) =>
    list.map((room) => <RoomRow key={room.id} room={room} userId={userId} />);
  const [projects, teams] = [of("project"), of("team")];
  const direct = of("direct").sort(newestFirst);
  return (
    <nav aria-label="Chats" className="flex h-full flex-col">
      <div className="relative p-3">
        <Search className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-text-muted" />
        <Input
          type="search"
          aria-label="Search messages"
          placeholder="Search messages"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          className="h-9 pl-9"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3">
        {query.trim() !== "" && <FoundMessages query={query.trim()} rooms={rooms} />}
        {query.trim() === "" && (
          <>
            {projects.length > 0 && <Group title="Projects">{rows(projects)}</Group>}
            {teams.length > 0 && <Group title="Teams">{rows(teams)}</Group>}
            <Group
              title="Direct messages"
              action={<NewChatDialog people={people} onStarted={onStarted} />}
            >
              {rows(direct)}
              {direct.length === 0 && (
                <p className="px-2 text-xs/5 text-text-muted">Write to someone with the plus.</p>
              )}
            </Group>
          </>
        )}
      </div>
    </nav>
  );
}
