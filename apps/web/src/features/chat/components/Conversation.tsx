import { EVERYONE, type ChatMessage, type ChatRoom, type Project } from "@devidian/shared";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { FileViewer } from "../../../components/ui/files/FileViewer.js";
import type { ViewerFile } from "../../../components/ui/files/viewer-file.js";
import { changedHere } from "../../../lib/live/live-connection.js";
import { ChatContext, type ChatActions } from "../chat-context.js";
import { editMessage, muteRoom, reactTo, readRoom, sendMessage } from "../chat.api.js";
import { lastOwn } from "../last-own.js";
import type { WrittenMessage } from "../use-composer.js";
import { useMessages } from "../use-messages.js";
import { DeleteMessageDialog } from "./DeleteMessageDialog.js";
import { MessageList } from "./MessageList.js";
import { MessageTaskDialog } from "./MessageTaskDialog.js";
import { RoomComposer } from "./RoomComposer.js";
import { RoomHeader } from "./RoomHeader.js";
import { ThreadPanel } from "./ThreadPanel.js";

export interface ConversationPlace {
  message?: string | undefined;
  thread?: string | undefined;
}

interface ConversationProps {
  room: ChatRoom;
  userId: string;
  projects: Pick<Project, "key" | "name">[];
  place: ConversationPlace;
  onPlace: (place: ConversationPlace) => void;
  // Off where something else says already what this is.
  named?: boolean;
}

// One chat, with a thread next to it when one is open.
export function Conversation(props: ConversationProps) {
  const { room, userId, projects, place, onPlace, named = true } = props;
  // For a reply, the chat itself shows the message it is under.
  const target = place.message && (place.thread ?? place.message);
  const list = useMessages(room.id, { messageId: target, unread: room.unread });
  const asked = useRef(target);
  const [editing, setEditing] = useState<string>();
  const [deleting, setDeleting] = useState<ChatMessage>();
  const [making, setMaking] = useState<ChatMessage>();
  const [viewing, setViewing] = useState<{ file: ViewerFile; among: ViewerFile[] }>();
  const [sent, setSent] = useState(0);
  const [failed, setFailed] = useState(false);
  const { page } = list;

  const goTo = useEffectEvent((id: string | undefined) => {
    if (id && id !== asked.current && !list.isShown(id)) {
      void list.open(id);
    }
    asked.current = id;
  });
  useEffect(() => {
    goTo(target);
  }, [target]);

  async function save(work: () => Promise<unknown>) {
    try {
      await work();
    } catch {
      setFailed(true);
      return false;
    }
    setFailed(false);
    changedHere(room.id);
    return true;
  }

  async function send(written: WrittenMessage) {
    const saved = await save(() => sendMessage(room.id, written));
    if (!saved) {
      return false;
    }
    if (page?.newer || place.message) {
      onPlace({ thread: place.thread });
      await list.open(undefined);
    } else {
      await list.refresh();
    }
    setSent((count) => count + 1);
    return true;
  }

  const nameable = useMemo(() => [...room.people, EVERYONE], [room.people]);
  const actions: ChatActions = {
    room,
    userId,
    people: room.people,
    nameable,
    react: (message, emoji, on) => void save(() => reactTo(message.id, emoji, on)),
    edit: (message, written) => save(() => editMessage(message.id, written)),
    askDelete: setDeleting,
    askTask: setMaking,
    openThread: (thread) => {
      onPlace({ thread });
    },
    openFile: (file, among) => {
      setViewing({ file, among });
    },
  };

  return (
    <ChatContext.Provider value={actions}>
      <div className="flex min-h-0 min-w-0 flex-1">
        <section aria-label={room.name} className="flex min-w-0 flex-1 flex-col">
          <RoomHeader
            room={room}
            userId={userId}
            named={named}
            onMute={(muted) => void save(() => muteRoom(room.id, muted))}
          />
          {(failed || list.failed) && (
            <div className="px-4 pt-3 md:px-6">
              <Alert>Something went wrong with this chat. Try again.</Alert>
            </div>
          )}
          {!page && <div className="flex-1" />}
          {page && (
            <MessageList
              page={page}
              list={list}
              sent={sent}
              messageId={target}
              editing={editing}
              onEditing={setEditing}
              onUnread={(messageId) => save(() => readRoom(room.id, { messageId, unread: true }))}
              onLatest={() => {
                onPlace({ thread: place.thread });
                if (page.newer) {
                  void list.open(undefined);
                }
              }}
            />
          )}
          <RoomComposer
            onSend={send}
            onEditLast={() => {
              setEditing(lastOwn(page?.messages ?? [], userId)?.id);
            }}
          />
        </section>
        {place.thread && (
          <ThreadPanel key={place.thread} id={place.thread} messageId={place.message} />
        )}
      </div>
      {deleting && (
        <DeleteMessageDialog
          message={deleting}
          onClose={() => {
            setDeleting(undefined);
          }}
          onDeleted={() => {
            changedHere(room.id);
          }}
        />
      )}
      {making && (
        <MessageTaskDialog
          message={making}
          projects={projects}
          onClose={() => {
            setMaking(undefined);
          }}
          onMade={() => {
            changedHere(room.id);
          }}
        />
      )}
      {viewing && (
        <FileViewer
          files={viewing.among}
          file={viewing.file}
          onShow={(id) => {
            const file = viewing.among.find((one) => one.id === id);
            if (file) {
              setViewing({ ...viewing, file });
            }
          }}
          onClose={() => {
            setViewing(undefined);
          }}
        />
      )}
    </ChatContext.Provider>
  );
}
