import { taskRef } from "@devidian/shared";
import type { FoundMention } from "../../components/ui/rich-text/mention-context.js";
import { noteLink, vaultName, type Viewer } from "./search-items.js";
import { searchAll } from "./search.api.js";

const SHOWN = 4;

// The tasks and notes someone can name in a text.
export async function findMentions(query: string, viewer: Viewer): Promise<FoundMention[]> {
  const { tasks, notes } = await searchAll(query);
  return [
    ...tasks
      // The number of a task without a project means nothing to others.
      .filter(({ projectName }) => projectName !== "")
      .slice(0, SHOWN)
      .map(({ id, title, projectKey, projectName, number }) => ({
        id,
        kind: "task" as const,
        label: title,
        reference: taskRef(projectKey, number),
        detail: projectName,
      })),
    ...notes.slice(0, SHOWN).map((note) => ({
      id: note.id,
      kind: "note" as const,
      label: note.title,
      detail: vaultName(note, viewer),
      href: `${window.location.origin}${noteLink(note)}`,
      vaultId: note.vaultId,
    })),
  ];
}
