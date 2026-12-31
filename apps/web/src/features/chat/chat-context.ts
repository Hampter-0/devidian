import type { ChatMessage, ChatRoom, Person } from "@devidian/shared";
import { createContext, useContext } from "react";
import type { ViewerFile } from "../../components/ui/files/viewer-file.js";
import type { WrittenMessage } from "./use-composer.js";

// What every message of the open chat can do.
export interface ChatActions {
  room: ChatRoom;
  userId: string;
  people: Person[];
  // Who a message can name: them, or everyone at once.
  nameable: Person[];
  react: (message: ChatMessage, emoji: string, on: boolean) => void;
  edit: (message: ChatMessage, written: WrittenMessage) => Promise<boolean>;
  askDelete: (message: ChatMessage) => void;
  askTask: (message: ChatMessage) => void;
  openThread: (id: string | undefined) => void;
  openFile: (file: ViewerFile, among: ViewerFile[]) => void;
}

export const ChatContext = createContext<ChatActions | null>(null);

export function useChat() {
  const value = useContext(ChatContext);
  if (!value) {
    throw new Error("useChat needs a ChatContext provider");
  }
  return value;
}
