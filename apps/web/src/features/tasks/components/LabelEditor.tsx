import type { Label } from "@devidian/shared";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { LabelActions } from "../use-labels.js";
import { LabelColors } from "./LabelColors.js";

interface LabelEditorProps {
  label: Label;
  labels: LabelActions;
  onDone: () => void;
}

// Renaming, recolouring and removing a label changes it on every task that has it.
export function LabelEditor({ label, labels, onDone }: LabelEditorProps) {
  const [name, setName] = useState(label.name);
  const [color, setColor] = useState(label.color);

  // Dragging in the colour field changes the colour many times a second; save once it settles.
  useEffect(() => {
    if (color === label.color) {
      return undefined;
    }
    const timer = setTimeout(() => void labels.update(label, { color }), 400);
    return () => {
      clearTimeout(timer);
    };
  }, [color, label, labels]);

  function saveName() {
    const trimmed = name.trim();
    if (trimmed && trimmed !== label.name) {
      void labels.update(label, { name: trimmed });
    }
  }

  return (
    <div className="space-y-3 p-1.5">
      <button
        type="button"
        onClick={onDone}
        className="flex cursor-pointer items-center gap-1.5 text-xs text-text-muted hover:text-text"
      >
        <ArrowLeft className="size-3.5" />
        Labels
      </button>
      <input
        aria-label="Label name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
        }}
        onBlur={saveName}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            saveName();
            onDone();
          }
        }}
        className="w-full rounded-md border border-border bg-panel px-2 py-1.5 text-sm outline-none focus:border-obsidian-500"
      />
      <LabelColors
        color={color}
        onPick={(picked) => {
          setColor(picked);
          void labels.update(label, { color: picked });
        }}
        onDrag={setColor}
      />
      <button
        type="button"
        onClick={() => {
          void labels.remove(label);
          onDone();
        }}
        className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-danger hover:bg-border/70"
      >
        <Trash2 className="size-4" />
        Delete label
      </button>
    </div>
  );
}
