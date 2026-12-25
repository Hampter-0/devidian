import { draftIn, keepDraft } from "../drafts.js";
import { useChat } from "../chat-context.js";
import type { WrittenMessage } from "../use-composer.js";
import { useTyping } from "../use-typing.js";
import { useState } from "react";
import { MessageComposer } from "./MessageComposer.js";
import { TypingLine } from "./TypingLine.js";

interface RoomComposerProps {
  // The thread it goes in; left out for the chat itself.
  threadId?: string;
  onSend: (message: WrittenMessage) => Promise<boolean>;
  onEditLast: () => void;
}

// Where you write to a chat or thread, with who else is writing there.
export function RoomComposer({ threadId, onSend, onEditLast }: RoomComposerProps) {
  const { room, people } = useChat();
  const place = threadId ?? room.id;
  const [initial] = useState(() => draftIn(place));
  const [text, setText] = useState(initial);
  const typists = useTyping(room.id, place, text);
  let label = `Message ${room.name}`;
  if (threadId) {
    label = "Reply";
  }
  return (
    <div className="px-4 pt-1 md:px-6">
      <MessageComposer
        roomId={room.id}
        label={label}
        placeholder={label}
        people={people}
        initial={initial}
        autoFocus
        onSave={onSend}
        onEditLast={onEditLast}
        onText={(next) => {
          setText(next);
          keepDraft(place, next);
        }}
      />
      <TypingLine people={typists} />
    </div>
  );
}
