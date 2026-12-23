import { FilePlus2, FolderPlus, Search } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { cn } from "../../../lib/cn.js";
import { useNoteSearch } from "../use-note-search.js";
import { useVaultContext } from "../vault-context.js";
import { NoteMatches } from "./NoteMatches.js";
import { TreeLevel } from "./TreeLevel.js";

const NOTHING = "px-2 py-1.5 text-sm text-text-muted";

// The vault's folders and notes, or what a search finds in them.
export function VaultSidebar({ className }: { className?: string }) {
  const { base, vault, failure, drag, open, addNote, addFolder } = useVaultContext();
  const [query, setQuery] = useState("");
  const found = useNoteSearch(base, query);
  const searching = query.trim() !== "";
  const empty = vault.notes.length + vault.folders.length === 0;
  return (
    <section
      aria-label="Notes"
      className={cn("w-full shrink-0 flex-col border-border md:w-72 md:border-r", className)}
    >
      <div className="flex items-center gap-1 p-3">
        <div className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-border px-2 focus-within:border-obsidian-500">
          <Search className="size-4 shrink-0 text-text-muted" />
          <input
            aria-label="Search notes"
            placeholder="Search notes"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted"
          />
        </div>
        <Tooltip content="New note">
          <Button
            variant="ghost"
            size="icon"
            aria-label="New note"
            className="size-8"
            onClick={() => void addNote(null)}
          >
            <FilePlus2 />
          </Button>
        </Tooltip>
        <Tooltip content="New folder">
          <Button
            variant="ghost"
            size="icon"
            aria-label="New folder"
            className="size-8"
            onClick={() => void addFolder(null)}
          >
            <FolderPlus />
          </Button>
        </Tooltip>
      </div>
      {failure && (
        <div className="px-3 pb-3">
          <Alert>{failure}</Alert>
        </div>
      )}
      {searching && (
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-6">
          {found?.matches && (
            <NoteMatches
              label="Found notes"
              matches={found.matches}
              onOpen={(id) => void open(id)}
            />
          )}
          {found?.matches?.length === 0 && <p className={NOTHING}>No notes found.</p>}
          {found && !found.matches && <p className={NOTHING}>Could not search. Try again.</p>}
        </div>
      )}
      {!searching && (
        <div
          {...drag.target(null)}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto px-2 pb-6",
            drag.isOver(null) && "bg-obsidian-500/10",
          )}
        >
          {empty && <p className={NOTHING}>No notes yet.</p>}
          <TreeLevel folderId={null} depth={0} />
        </div>
      )}
    </section>
  );
}
