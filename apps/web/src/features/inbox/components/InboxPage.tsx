import type {
  InboxChat,
  InboxDecision,
  InboxMeeting,
  InboxNotification,
  InboxSprint,
  InboxTask,
  InboxVaultItem,
  InboxView,
  Person,
} from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { filterCount, type InboxFilters } from "../inbox-search.js";
import { useDensity } from "../use-density.js";
import { useInbox } from "../use-inbox.js";
import { InboxList } from "./InboxList.js";
import { InboxToolbar } from "./InboxToolbar.js";

interface InboxPageProps {
  view: InboxView;
  filters: InboxFilters;
  people: Person[];
  selectedId: string | undefined;
  // Leaves room for the open task beside the list.
  besideTask: boolean;
  onFiltersChange: (changes: InboxFilters) => void;
  onOpen: (item: InboxNotification, task: InboxTask) => void;
  onOpenVaultItem: (item: InboxNotification, vaultItem: InboxVaultItem) => void;
  onOpenSprint: (sprint: InboxSprint) => void;
  onOpenMeeting: (meeting: InboxMeeting) => void;
  onOpenChat: (chat: InboxChat) => void;
  onOpenDecision: (decision: InboxDecision) => void;
  onCloseTask: () => void;
  onCompleteTask: (task: InboxTask, completed: boolean) => Promise<unknown>;
}

export function InboxPage(props: InboxPageProps) {
  const { view, filters, people, selectedId, besideTask, onOpen, onCompleteTask } = props;
  const inbox = useInbox(view, filters);
  const { density, setDensity } = useDensity();

  function markRead(item: InboxNotification) {
    if (!item.read) {
      void inbox.change(item, { read: true });
    }
  }

  return (
    <div className={cn(besideTask && "lg:pr-[36rem]")}>
      <InboxToolbar
        filters={filters}
        people={people}
        density={density}
        onChange={props.onFiltersChange}
        onDensityChange={setDensity}
        onArchiveAll={() => void inbox.archiveAll()}
      />
      <div className="px-1 pt-4 md:px-7">
        <InboxList
          inbox={inbox}
          view={view}
          sort={filters.sort ?? "newest"}
          filtered={filterCount(filters) > 0}
          selectedId={selectedId}
          density={density}
          people={people}
          today={todayIsoDate()}
          onOpen={(item, task) => {
            markRead(item);
            onOpen(item, task);
          }}
          onOpenVaultItem={(item, vaultItem) => {
            markRead(item);
            props.onOpenVaultItem(item, vaultItem);
          }}
          onOpenMeeting={(item, meeting) => {
            markRead(item);
            props.onOpenMeeting(meeting);
          }}
          onOpenChat={(item, chat) => {
            markRead(item);
            props.onOpenChat(chat);
          }}
          onOpenDecision={(item, decision) => {
            markRead(item);
            props.onOpenDecision(decision);
          }}
          onOpenSprint={(item, sprint) => {
            markRead(item);
            props.onOpenSprint(sprint);
          }}
          onToggleTask={(task) =>
            void inbox.completeTask(task, (completed) => onCompleteTask(task, completed))
          }
          onArchived={(item) => {
            if (item.id === selectedId) {
              props.onCloseTask();
            }
          }}
        />
      </div>
    </div>
  );
}
