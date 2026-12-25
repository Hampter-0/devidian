import { createFileRoute, getRouteApi, Outlet, redirect, useMatch } from "@tanstack/react-router";
import { RoomList } from "../../features/chat/components/RoomList.js";
import { useRooms } from "../../features/chat/rooms.js";
import { cn } from "../../lib/cn.js";

export const Route = createFileRoute("/_app/chat")({
  staticData: { title: "Chat" },
  beforeLoad: ({ context }) => {
    if (context.user.role === "guest") {
      throw redirect({ to: "/" });
    }
  },
  component: ChatLayout,
});

const app = getRouteApi("/_app");

function ChatLayout() {
  const { user } = Route.useRouteContext();
  const { members } = app.useLoaderData();
  const navigate = Route.useNavigate();
  const rooms = useRooms();
  const open = useMatch({ from: "/_app/chat/$roomId", shouldThrow: false }) !== undefined;
  const people = members.filter(({ id, role }) => id !== user.id && role !== "guest");
  return (
    <div data-fill-page className="flex min-h-0 flex-1">
      <div
        className={cn(
          "w-full shrink-0 border-border md:block md:w-64 md:border-r",
          open && "hidden",
        )}
      >
        {rooms && (
          <RoomList
            rooms={rooms}
            userId={user.id}
            people={people}
            onStarted={(roomId) => void navigate({ to: "/chat/$roomId", params: { roomId } })}
          />
        )}
      </div>
      <div className={cn("min-w-0 flex-1 md:flex", !open && "hidden", open && "flex")}>
        <Outlet />
      </div>
    </div>
  );
}
