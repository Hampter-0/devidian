import { noteTitleSchema } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { CalendarDays, FilePlus, FolderPlus } from "lucide-react";
import { showProblem } from "../../components/ui/toasts.js";
import { ApiError } from "../../lib/api.js";
import { localMoment } from "../../lib/local-moment.js";
import { openDaily } from "../vault/daily.api.js";
import { createNote, MY_VAULT } from "../vault/vault.api.js";
import type { SearchItem } from "./search-items.js";

function problemOf(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "Your vault already has a note with that name";
  }
  return "Could not make the note";
}

// Things to do from the search; a new note can get what was typed as its name.
export function useSearchActions(onNewProject: () => void) {
  const router = useRouter();

  async function openNew(make: () => Promise<{ id: string }>) {
    try {
      const { id } = await make();
      router.history.push(`/vault?note=${id}`);
    } catch (error) {
      showProblem(problemOf(error));
    }
  }

  function newNote(title: string): SearchItem[] {
    const name = noteTitleSchema.safeParse(title);
    if (title !== "" && !name.success) {
      return [];
    }
    let label = "New note";
    if (name.data) {
      label = `New note “${name.data}”`;
    }
    const run = () =>
      void openNew(() => createNote(MY_VAULT, { title: name.data, folderId: null }));
    return [{ id: "new-note", kind: "action", label, icon: <FilePlus />, target: { run } }];
  }

  return (query: string): SearchItem[] => [
    ...newNote(query),
    {
      id: "daily-note",
      kind: "action",
      label: "Today's note",
      keywords: "daily",
      icon: <CalendarDays />,
      target: { run: () => void openNew(() => openDaily(MY_VAULT, localMoment())) },
    },
    {
      id: "new-project",
      kind: "action",
      label: "New project",
      keywords: "create add",
      icon: <FolderPlus />,
      target: { run: onNewProject },
    },
  ];
}
