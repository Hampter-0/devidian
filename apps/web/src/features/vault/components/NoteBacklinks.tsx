import type { NoteMatch } from "@devidian/shared";
import { NoteMatches } from "./NoteMatches.js";

interface NoteBacklinksProps {
  backlinks: NoteMatch[];
  onOpen: (id: string) => void;
}

export function NoteBacklinks({ backlinks, onOpen }: NoteBacklinksProps) {
  return (
    <section aria-label="Backlinks" className="mt-10 border-t border-border pt-5">
      <h2 className="pb-2 text-sm font-medium">Linked from</h2>
      {backlinks.length === 0 && (
        <p className="text-sm text-text-muted">No other notes link to this one.</p>
      )}
      <div className="-mx-2">
        <NoteMatches label="Notes that link here" matches={backlinks} onOpen={onOpen} />
      </div>
    </section>
  );
}
