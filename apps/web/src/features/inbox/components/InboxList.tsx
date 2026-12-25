import type { InboxSort, InboxView } from "@devidian/shared";
import { Archive, AtSign, Bookmark, Inbox as InboxIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { groupByDay } from "../day-groups.js";
import type { Inbox } from "../use-inbox.js";
import { InboxItem, type InboxItemProps } from "./InboxItem.js";

interface InboxListProps extends Omit<InboxItemProps, "item" | "selected" | "inbox"> {
  inbox: Inbox;
  view: InboxView;
  sort: InboxSort;
  filtered: boolean;
  selectedId: string | undefined;
}

const EMPTY: Record<InboxView, { icon: ReactNode; title: string; description: string }> = {
  activity: {
    icon: <InboxIcon />,
    title: "You're all caught up",
    description: "What happens to your tasks and notes, and to what you follow, shows up here.",
  },
  bookmarks: {
    icon: <Bookmark />,
    title: "No bookmarks",
    description: "Bookmark a notification to find it back here.",
  },
  archive: {
    icon: <Archive />,
    title: "Nothing archived",
    description: "Notifications you archive move here.",
  },
  mentions: {
    icon: <AtSign />,
    title: "No mentions",
    description: "When someone types @ and your name, it shows up here.",
  },
};

function EmptyInbox({ view, filtered }: { view: InboxView; filtered: boolean }) {
  if (filtered) {
    return (
      <EmptyState
        icon={<InboxIcon />}
        title="Nothing matches"
        description="Change or clear the filters to see more."
      />
    );
  }
  return <EmptyState {...EMPTY[view]} />;
}

export function InboxList(props: InboxListProps) {
  const { view, sort, filtered, selectedId, ...itemProps } = props;
  const { inbox, today } = itemProps;
  if (inbox.failed) {
    return (
      <p role="alert" className="px-3 text-sm text-danger">
        Something went wrong. Try again in a moment.
      </p>
    );
  }
  if (inbox.loading) {
    return null;
  }
  if (inbox.items.length === 0) {
    return <EmptyInbox view={view} filtered={filtered} />;
  }
  let groups = groupByDay(inbox.items, today);
  if (sort === "relevance") {
    groups = [{ label: "Most relevant first", items: inbox.items }];
  }
  return (
    <div className="max-w-[52rem] space-y-6">
      {groups.map(({ label, items }) => (
        <section key={label} aria-label={label}>
          <h2 className="mx-3 mb-1 border-b border-border pb-2 text-sm font-semibold">{label}</h2>
          <ul>
            {items.map((item) => (
              <InboxItem
                key={item.id}
                {...itemProps}
                item={item}
                selected={item.id === selectedId}
              />
            ))}
          </ul>
        </section>
      ))}
      {inbox.more && (
        <div className="text-center">
          <Button variant="secondary" size="sm" onClick={inbox.showMore}>
            Show more
          </Button>
        </div>
      )}
      {view === "activity" && !inbox.more && (
        <div className="text-center">
          <Button variant="ghost" size="sm" onClick={() => void inbox.archiveAll()}>
            Archive all notifications
          </Button>
        </div>
      )}
    </div>
  );
}
