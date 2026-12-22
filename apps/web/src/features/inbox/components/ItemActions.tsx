import type { InboxNotification } from "@devidian/shared";
import {
  Archive,
  ArchiveRestore,
  Bookmark,
  BookmarkX,
  Mail,
  MailOpen,
  MoreHorizontal,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import type { Inbox } from "../use-inbox.js";

interface Action {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
}

interface ItemActionsProps {
  item: InboxNotification;
  inbox: Inbox;
  onArchived: () => void;
}

function readAction({ item, inbox }: ItemActionsProps): Action {
  const onSelect = () => void inbox.change(item, { read: !item.read });
  if (item.read) {
    return { label: "Mark as unread", icon: <Mail />, onSelect };
  }
  return { label: "Mark as read", icon: <MailOpen />, onSelect };
}

function bookmarkAction({ item, inbox }: ItemActionsProps): Action {
  const onSelect = () => void inbox.change(item, { bookmarked: !item.bookmarked });
  if (item.bookmarked) {
    return { label: "Remove bookmark", icon: <BookmarkX />, onSelect };
  }
  return { label: "Bookmark", icon: <Bookmark />, onSelect };
}

function archiveAction({ item, inbox, onArchived }: ItemActionsProps): Action {
  if (item.archived) {
    return {
      label: "Move to inbox",
      icon: <ArchiveRestore />,
      onSelect: () => void inbox.change(item, { archived: false }),
    };
  }
  return {
    label: "Archive",
    icon: <Archive />,
    onSelect: () => {
      onArchived();
      void inbox.archive(item);
    },
  };
}

// Buttons that show when you point at the notification; a small screen has a menu instead.
export function ItemActions(props: ItemActionsProps) {
  const actions = [readAction(props), bookmarkAction(props), archiveAction(props)];
  return (
    <>
      <span className="hidden items-center md:flex md:opacity-0 md:group-hover/item:opacity-100 md:group-has-focus-visible/item:opacity-100">
        {actions.map(({ label, icon, onSelect }) => (
          <Button
            key={label}
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            onClick={onSelect}
            className="size-7"
          >
            {icon}
          </Button>
        ))}
      </span>
      <span className="md:hidden">
        <DropdownMenu
          align="end"
          items={actions}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Notification actions"
            >
              <MoreHorizontal />
            </Button>
          }
        />
      </span>
    </>
  );
}
