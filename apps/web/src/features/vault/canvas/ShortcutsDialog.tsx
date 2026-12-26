import { CircleHelp, Search } from "lucide-react";
import { useState } from "react";
import { Dialog } from "../../../components/ui/Dialog.js";
import { shortcutGroups } from "./canvas-shortcuts.js";
import { CanvasButton } from "./CanvasButton.js";
import { KeyCaps } from "./KeyCaps.js";

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Everything the keyboard can do here, to look through or to search.
export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const groups = shortcutGroups()
    .map(({ title, shortcuts }) => ({
      title,
      shortcuts: shortcuts.filter(({ label }) => `${title} ${label}`.toLowerCase().includes(words)),
    }))
    .filter(({ shortcuts }) => shortcuts.length > 0);
  return (
    <Dialog
      title="Keyboard shortcuts"
      className="max-w-2xl"
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        <CanvasButton
          label="Keyboard shortcuts"
          className="rounded-full border border-border bg-panel pointer-coarse:hidden"
        >
          <CircleHelp />
        </CanvasButton>
      }
    >
      <label className="flex shrink-0 items-center gap-2 rounded-md border border-border bg-bg px-3 focus-within:border-obsidian-500">
        <Search aria-hidden className="size-4 text-text-muted" />
        <input
          autoFocus
          aria-label="Search shortcuts"
          placeholder="Search shortcuts"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted"
        />
      </label>
      <div className="h-[55dvh] overflow-y-auto pr-3 text-sm">
        {groups.map(({ title, shortcuts }) => (
          <section
            key={title}
            className="grid gap-x-6 border-b border-border py-4 first:pt-0 last:border-b-0 sm:grid-cols-[10rem_1fr]"
          >
            <h3 className="py-1 font-semibold">{title}</h3>
            <dl>
              {shortcuts.map(({ label, keys }) => (
                <div key={label} className="flex items-center justify-between gap-4 py-1">
                  <dt className="text-text-muted">{label}</dt>
                  <dd>
                    <KeyCaps keys={keys} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        {groups.length === 0 && <p className="text-text-muted">Nothing found</p>}
      </div>
    </Dialog>
  );
}
