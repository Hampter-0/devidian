import { useNavigate } from "@tanstack/react-router";
import { showProblem } from "../../components/ui/toasts.js";
import { startChat } from "./chat.api.js";
import { refreshRooms } from "./rooms.js";

// Opens the chat with one person, and starts it when there is none yet.
export function useMessagePerson() {
  const navigate = useNavigate();
  return async (personId: string) => {
    try {
      const roomId = await startChat([personId]);
      await refreshRooms();
      await navigate({ to: "/chat/$roomId", params: { roomId } });
    } catch {
      showProblem("Could not open the chat. Try again.");
    }
  };
}
