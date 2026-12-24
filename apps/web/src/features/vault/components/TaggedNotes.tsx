import { Pencil, X } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { pathName } from "../vault-tree.js";
import { notesWithTag } from "../tag-tree.js";
import { useVaultContext } from "../vault-context.js";
import { NoteMatches } from "./NoteMatches.js";

// The notes with the picked tag, instead of the tree.
export function TaggedNotes({ tag }: { tag: string }) {
  const { vault, filter, open, setRenamingTag } = useVaultContext();
  const matches = notesWithTag(vault.notes, tag).map(({ id, title, folderId }) => ({
    id,
    title,
    excerpt: pathName(vault.folders, folderId ?? ""),
  }));
  return (
    <>
      <div className="flex h-9 items-center gap-1 pl-2">
        <h2 className="min-w-0 flex-1 truncate text-sm font-medium text-obsidian-300">#{tag}</h2>
        {vault.full && matches.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="Rename tag"
            title="Rename tag"
            onClick={() => {
              setRenamingTag(tag);
            }}
          >
            <Pencil />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="Show all notes"
          title="Show all notes"
          onClick={() => {
            filter.showTag(undefined);
          }}
        >
          <X />
        </Button>
      </div>
      <NoteMatches label={`Notes with #${tag}`} matches={matches} onOpen={(id) => void open(id)} />
      {matches.length === 0 && (
        <p className="px-2 py-1.5 text-sm text-text-muted">No notes with this tag.</p>
      )}
    </>
  );
}
