import {
  EVERYONE,
  type InboxChat,
  type InboxDecision,
  type InboxMeeting,
  type InboxNotification,
  type InboxSprint,
  type InboxTask,
  type InboxVaultItem,
  type Person,
} from "@devidian/shared";
import { Bell, Bookmark, CalendarCheck, Paperclip, Rocket } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { cn } from "../../../lib/cn.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { notificationText, notificationTitle } from "../notification-text.js";
import type { Density } from "../use-density.js";
import type { Inbox } from "../use-inbox.js";
import { CommentExcerpt } from "./CommentExcerpt.js";
import { DayTasks } from "./DayTasks.js";
import { ItemActions } from "./ItemActions.js";

export interface InboxItemProps {
  item: InboxNotification;
  inbox: Inbox;
  density: Density;
  people: Person[];
  today: string;
  selected: boolean;
  onOpen: (item: InboxNotification, task: InboxTask) => void;
  onOpenVaultItem: (item: InboxNotification, vaultItem: InboxVaultItem) => void;
  onOpenSprint: (item: InboxNotification, sprint: InboxSprint) => void;
  onOpenMeeting: (item: InboxNotification, meeting: InboxMeeting) => void;
  onOpenChat: (item: InboxNotification, chat: InboxChat) => void;
  onOpenDecision: (item: InboxNotification, decision: InboxDecision) => void;
  onToggleTask: (task: InboxTask) => void;
  onArchived: (item: InboxNotification) => void;
}

function ItemIcon({ item }: { item: InboxNotification }) {
  if (item.kind === "today") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
        <CalendarCheck className="size-4" />
      </span>
    );
  }
  if (item.kind === "reminder") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-obsidian-500/20 text-obsidian-300">
        <Bell className="size-4" />
      </span>
    );
  }
  if (item.kind === "sprint") {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-obsidian-500/20 text-obsidian-300">
        <Rocket className="size-4" />
      </span>
    );
  }
  return (
    <span aria-hidden className="flex shrink-0">
      <Avatar name={item.actor?.name ?? "Someone"} src={item.actor?.image} />
    </span>
  );
}

function Marks({ item }: { item: InboxNotification }) {
  return (
    <span className="pointer-events-none flex h-7 items-center gap-2 md:absolute md:inset-y-0 md:right-1 md:group-hover/item:opacity-0 md:group-has-focus-visible/item:opacity-0">
      {item.bookmarked && <Bookmark className="size-4 fill-current text-obsidian-300" />}
      {!item.read && (
        <span role="img" aria-label="Unread" className="size-2 rounded-full bg-obsidian-500" />
      )}
    </span>
  );
}

export function InboxItem(props: InboxItemProps) {
  const { item, inbox, density, people, today, selected } = props;
  const {
    onOpen,
    onOpenVaultItem,
    onOpenSprint,
    onOpenMeeting,
    onOpenChat,
    onOpenDecision,
    onToggleTask,
    onArchived,
  } = props;
  const compact = density === "compact";
  const { task, vaultItem, sprint, meeting, chat, decision } = item;
  const openable = (task ?? vaultItem ?? sprint ?? meeting ?? chat ?? decision) !== null;
  let nameable = people;
  if (chat) {
    nameable = [...people, EVERYONE];
  }
  const hasComment = item.storyId !== null || item.noteCommentId !== null || chat !== null;
  const title = notificationTitle(item, today);

  function open() {
    if (task) {
      onOpen(item, task);
    }
    if (vaultItem) {
      onOpenVaultItem(item, vaultItem);
    }
    if (sprint) {
      onOpenSprint(item, sprint);
    }
    if (meeting) {
      onOpenMeeting(item, meeting);
    }
    if (chat) {
      onOpenChat(item, chat);
    }
    if (decision) {
      onOpenDecision(item, decision);
    }
  }

  return (
    <li
      aria-current={selected || undefined}
      className={cn(
        "group/item relative flex gap-3 rounded-lg px-3 py-3 hover:bg-white/4",
        compact && "py-1.5",
        selected && "bg-obsidian-500/15 hover:bg-obsidian-500/15",
      )}
    >
      {openable && (
        <button
          type="button"
          aria-label={`Open ${title}`}
          onClick={open}
          className="absolute inset-0 cursor-pointer rounded-lg"
        />
      )}
      <ItemIcon item={item} />
      <div className="pointer-events-none min-w-0 flex-1 *:data-[slot=tasks]:pointer-events-auto">
        <div className={cn(compact && "flex min-h-8 flex-wrap items-center gap-x-2")}>
          <p className={cn("truncate text-sm", !item.read && "font-semibold")}>{title}</p>
          <p className="truncate text-xs/5 text-text-muted">
            {openable && `${notificationText(item, today)} - `}
            <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
          </p>
        </div>
        {!compact && item.kind === "attached" && (
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            <Paperclip aria-hidden className="size-3.5 shrink-0 text-text-muted" />
            <span className="truncate">{item.text}</span>
          </p>
        )}
        {!compact && hasComment && item.kind !== "attached" && (
          <CommentExcerpt text={item.text} people={nameable} />
        )}
        {item.kind === "today" && (
          <div data-slot="tasks">
            <DayTasks
              tasks={item.tasks}
              today={today}
              onOpen={(dayTask) => {
                onOpen(item, dayTask);
              }}
              onToggle={onToggleTask}
            />
          </div>
        )}
      </div>
      {/* The buttons always take their room, so the text doesn't move when they show. */}
      <div className="relative flex h-7 shrink-0 items-center">
        <Marks item={item} />
        <ItemActions
          item={item}
          inbox={inbox}
          onArchived={() => {
            onArchived(item);
          }}
        />
      </div>
    </li>
  );
}
