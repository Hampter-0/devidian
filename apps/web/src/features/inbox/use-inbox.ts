import {
  INBOX_MAX,
  INBOX_PAGE,
  type InboxNotification,
  type InboxPage,
  type InboxTask,
  type InboxView,
  type NotificationChanges,
} from "@devidian/shared";
import { useEffect, useState } from "react";
import { showToast } from "../../components/ui/toasts.js";
import type { InboxFilters } from "./inbox-search.js";
import { archiveAll, changeNotifications, listInbox } from "./inbox.api.js";
import { refreshUnread, useUnread } from "./unread.js";

// Whether something still belongs in the view after a change.
function belongs(view: InboxView, { archived, bookmarked }: InboxNotification) {
  if (view === "bookmarks") {
    return bookmarked;
  }
  return archived === (view === "archive");
}

function withTask(item: InboxNotification, id: string, completed: boolean): InboxNotification {
  const tasks = item.tasks.map((task) => {
    if (task.id !== id) {
      return task;
    }
    return { ...task, completed };
  });
  return { ...item, tasks };
}

// The notifications of a view, read again when a new one comes in.
export function useInbox(view: InboxView, filters: InboxFilters) {
  const [page, setPage] = useState<InboxPage>();
  const [limit, setLimit] = useState(INBOX_PAGE);
  const [failed, setFailed] = useState(false);
  // Goes up to read the list again.
  const [version, setVersion] = useState(0);
  const { latest } = useUnread();
  const query = JSON.stringify({ view, limit, ...filters });

  useEffect(() => {
    let active = true;
    listInbox(JSON.parse(query) as Parameters<typeof listInbox>[0])
      .then((next) => {
        if (active) {
          setPage(next);
          setFailed(false);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, [query, latest, version]);

  async function save(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      setFailed(true);
    }
    void refreshUnread();
  }

  function saveAndReload(action: () => Promise<void>) {
    return save(async () => {
      await action();
      setVersion((current) => current + 1);
    });
  }

  function edit(change: (item: InboxNotification) => InboxNotification) {
    setPage((current) => {
      const items = (current?.items ?? []).map(change).filter((item) => belongs(view, item));
      return { items, more: current?.more ?? false };
    });
  }

  // Shows the change at once.
  function change({ id }: InboxNotification, changes: NotificationChanges) {
    edit((item) => {
      if (item.id !== id) {
        return item;
      }
      return { ...item, ...changes };
    });
    return save(() => changeNotifications([id], changes));
  }

  function restore(ids: string[]) {
    void saveAndReload(() => changeNotifications(ids, { archived: false }));
  }

  return {
    items: page?.items ?? [],
    loading: page === undefined && !failed,
    more: page?.more === true && limit < INBOX_MAX,
    failed,
    showMore: () => {
      setLimit(Math.min(limit + INBOX_PAGE, INBOX_MAX));
    },
    change,
    archive: async (item: InboxNotification) => {
      await change(item, { archived: true });
      showToast("Notification archived", {
        label: "Undo",
        onSelect: () => {
          restore([item.id]);
        },
      });
    },
    archiveAll: () =>
      saveAndReload(async () => {
        const ids = await archiveAll();
        if (ids.length === 0) {
          return;
        }
        showToast("All notifications archived", {
          label: "Undo",
          onSelect: () => {
            restore(ids);
          },
        });
      }),
    completeTask: (task: InboxTask, saveTask: (completed: boolean) => Promise<unknown>) => {
      const completed = !task.completed;
      edit((item) => withTask(item, task.id, completed));
      return save(async () => {
        await saveTask(completed);
      });
    },
  };
}

export type Inbox = ReturnType<typeof useInbox>;
