import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";
import { EmptyState } from "../../components/ui/EmptyState.js";
import { Conversation } from "../../features/chat/components/Conversation.js";
import { keepLastRoom } from "../../features/chat/last-room.js";
import { useRooms } from "../../features/chat/rooms.js";

const placeSchema = z.object({
  message: z.uuid().optional().catch(undefined),
  thread: z.uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/_app/chat/$roomId")({
  validateSearch: placeSchema,
  component: OpenRoom,
});

const app = getRouteApi("/_app");

function OpenRoom() {
  const { roomId } = Route.useParams();
  const place = Route.useSearch();
  const { user } = Route.useRouteContext();
  const { projects } = app.useLoaderData();
  const navigate = Route.useNavigate();
  const rooms = useRooms();
  const room = rooms?.find(({ id }) => id === roomId);

  useEffect(() => {
    keepLastRoom(roomId);
  }, [roomId]);

  if (!rooms) {
    return null;
  }
  if (!room) {
    return (
      <div className="m-auto">
        <EmptyState
          icon={<MessageCircle />}
          title="This chat isn't here"
          description="It is gone, or you can't see it."
        />
      </div>
    );
  }
  return (
    <Conversation
      key={room.id}
      room={room}
      userId={user.id}
      projects={projects}
      place={place}
      onPlace={(search) => void navigate({ search })}
    />
  );
}
