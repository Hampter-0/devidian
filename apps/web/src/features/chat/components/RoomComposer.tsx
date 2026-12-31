import { inputOf } from "../../../components/ui/polls/poll-draft.js";
import { PollDialog } from "../../../components/ui/polls/PollDialog.js";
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
  const { room, nameable } = useChat();
  const place = threadId ?? room.id;
  const [initial] = useState(() => draftIn(place));
  const [text, setText] = useState(initial);
  const typists = useTyping(room.id, place, text);
  const [asking, setAsking] = useState(false);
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
        people={nameable}
        initial={initial}
        autoFocus
        onSave={onSend}
        onEditLast={onEditLast}
        onAskPoll={() => {
          setAsking(true);
        }}
        onText={(next) => {
          setText(next);
          keepDraft(place, next);
        }}
      />
      <TypingLine people={typists} />
      {asking && (
        <PollDialog
          onClose={() => {
            setAsking(false);
          }}
          onSave={async (draft) => {
            if (!(await onSend({ text: "", fileIds: [], poll: inputOf(draft) }))) {
              throw new Error("The poll wasn't sent");
            }
          }}
        />
      )}
    </div>
  );
}
