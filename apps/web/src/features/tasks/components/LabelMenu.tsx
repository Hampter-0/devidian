import type { Label } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import type { LabelActions } from "../use-labels.js";
import { LabelEditor } from "./LabelEditor.js";
import { LabelRow } from "./LabelRow.js";

interface LabelMenuProps {
  picked: Label[];
  labels: LabelActions;
  onChange: (labelIds: string[]) => void;
}

function toggled(picked: Label[], id: string) {
  const ids = picked.map((label) => label.id);
  if (ids.includes(id)) {
    return ids.filter((item) => item !== id);
  }
  return [...ids, id];
}

// Typing filters the labels; a name that doesn't exist yet can be made on the spot.
export function LabelMenu({ picked, labels, onChange }: LabelMenuProps) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Label | null>(null);
  const trimmed = query.trim();
  const shown = labels.list.filter((label) =>
    label.name.toLowerCase().includes(trimmed.toLowerCase()),
  );
  const exists = labels.list.some((label) => label.name.toLowerCase() === trimmed.toLowerCase());
  const current = labels.list.find((label) => label.id === editing?.id);

  if (current) {
    return (
      <LabelEditor
        label={current}
        labels={labels}
        onDone={() => {
          setEditing(null);
        }}
      />
    );
  }

  async function create() {
    const created = await labels.create(trimmed);
    setQuery("");
    if (created) {
      onChange([...picked.map((label) => label.id), created.id]);
    }
  }

  return (
    <>
      <input
        autoFocus
        aria-label="Find or add a label"
        placeholder="Find or add a label"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && trimmed && !exists) {
            void create();
          }
        }}
        className="mb-1 w-full rounded-md bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-text-muted"
      />
      {shown.map((label) => (
        <LabelRow
          key={label.id}
          label={label}
          picked={picked.some((item) => item.id === label.id)}
          onToggle={() => {
            onChange(toggled(picked, label.id));
          }}
          onEdit={() => {
            setEditing(label);
          }}
        />
      ))}
      {trimmed && !exists && (
        <button
          type="button"
          onClick={() => void create()}
          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-text hover:bg-border/70"
        >
          <Plus className="size-4 text-text-muted" />
          <span className="truncate">Create “{trimmed}”</span>
        </button>
      )}
    </>
  );
}
