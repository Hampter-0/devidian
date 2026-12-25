import { createFileRoute, Navigate } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { lastRoom } from "../../features/chat/last-room.js";
import { useRooms } from "../../features/chat/rooms.js";
import { useMedia } from "../../lib/use-media.js";

// On a small screen, the way back to the list.
const chatSearch = z.object({ list: z.boolean().optional().catch(undefined) });

export const Route = createFileRoute("/_app/chat/")({
  validateSearch: chatSearch,
  component: NoChat,
});

function NoChat() {
  const { list } = Route.useSearch();
  const rooms = useRooms();
  const isWide = useMedia("(min-width: 768px)");
  const last = rooms?.find(({ id }) => id === lastRoom());
  if (last && !list && isWide) {
    return <Navigate to="/chat/$roomId" params={{ roomId: last.id }} replace />;
  }
  return (
    <div className="m-auto">
      <EmptyState
        icon={<MessageCircle />}
        title="Choose a chat"
        description="Every project and team has a channel. Write to someone with the plus."
      />
    </div>
  );
}
