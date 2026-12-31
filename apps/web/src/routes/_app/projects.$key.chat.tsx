import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useEffect } from "react";
import { z } from "zod";
import { Conversation } from "../../features/chat/components/Conversation.js";
import { refreshRooms, useRooms } from "../../features/chat/rooms.js";

const placeSchema = z.object({
  message: z.uuid().optional().catch(undefined),
  thread: z.uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/_app/projects/$key/chat")({
  staticData: { title: "Chat" },
  validateSearch: placeSchema,
  component: ProjectChat,
});

const app = getRouteApi("/_app");
const projectRoute = getRouteApi("/_app/projects/$key");

function ProjectChat() {
  const { key } = Route.useParams();
  const place = Route.useSearch();
  const { user } = Route.useRouteContext();
  const { projects } = app.useLoaderData();
  const { project: current } = projectRoute.useLoaderData();
  const navigate = Route.useNavigate();
  const rooms = useRooms();
  const room = rooms?.find(({ project }) => project?.key === key.toUpperCase());
  const isMissing = rooms !== undefined && !room && !current.archived;
  useEffect(() => {
    if (isMissing) {
      void refreshRooms();
    }
  }, [isMissing]);
  if (current.archived) {
    return (
      <p className="px-6 text-sm text-text-muted md:px-10">
        An archived project has no chat. It is back when you restore the project.
      </p>
    );
  }
  return (
    <div data-fill-page className="-mt-8 flex min-h-0 flex-1">
      {room && (
        <Conversation
          key={room.id}
          room={room}
          userId={user.id}
          projects={projects}
          place={place}
          named={false}
          onPlace={(search) => void navigate({ search })}
        />
      )}
    </div>
  );
}
