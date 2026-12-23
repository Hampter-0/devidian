import type { NoteMatch } from "@devidian/shared";

interface NoteMatchesProps {
  label: string;
  matches: NoteMatch[];
  onOpen: (id: string) => void;
}

// Notes with the words they were found by.
export function NoteMatches({ label, matches, onOpen }: NoteMatchesProps) {
  return (
    <ul aria-label={label} className="space-y-0.5">
      {matches.map(({ id, title, excerpt }) => (
        <li key={id}>
          <button
            type="button"
            onClick={() => {
              onOpen(id);
            }}
            className="w-full cursor-pointer rounded-md px-2 py-1.5 text-left hover:bg-panel-raised"
          >
            <span className="block truncate text-sm font-medium">{title}</span>
            {excerpt && (
              <span className="line-clamp-2 text-xs break-words text-text-muted">{excerpt}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
