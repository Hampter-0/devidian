import type { ChatMessage } from "@devidian/shared";
import { FileCard } from "../../../components/ui/files/FileCard.js";
import { useChat } from "../chat-context.js";

export function MessageFiles({ message }: { message: ChatMessage }) {
  const { openFile } = useChat();
  const files = message.files.map((file) => ({ ...file, author: message.author }));
  return files.map((file) => (
    <FileCard
      key={file.id}
      file={file}
      onOpen={() => {
        openFile(file, files);
      }}
    />
  ));
}
