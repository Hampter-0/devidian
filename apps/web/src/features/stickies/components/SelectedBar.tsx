import type { StickyColor, StickyNote } from "@devidian/shared";
import { CopyPlus, ListChecks, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { BarButton } from "./BarButton.js";
import { colorName, ColorSwatch } from "./ColorSwatch.js";

interface SelectedBarProps {
  notes: StickyNote[];
  colors: StickyColor[];
  onColor: (color: string) => void;
  onMakeTasks: (ids: string[]) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

function taskLabel(count: number) {
  if (count === 1) {
    return "Make task";
  }
  return `Make ${String(count)} tasks`;
}

// What you can do with everything that is selected.
export function SelectedBar(props: SelectedBarProps) {
  const { notes, colors, onColor, onMakeTasks, onDuplicate, onRemove } = props;
  const open = notes.filter(({ task, text }) => !task && text.trim());
  return (
    <div
      role="toolbar"
      aria-label="Selection"
      className="flex max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] rounded-xl border border-border bg-panel p-1.5 shadow-lg shadow-black/30"
    >
      {notes.length > 0 && (
        <div className="flex gap-2 px-1">
          {colors.map((color) => (
            <ColorSwatch
              key={color.id}
              color={color}
              label={colorName(color)}
              aria-pressed={notes.every((note) => note.color === color.id)}
              onClick={() => {
                onColor(color.id);
              }}
            />
          ))}
        </div>
      )}
      {open.length > 0 && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            onMakeTasks(open.map(({ id }) => id));
          }}
        >
          <ListChecks />
          {taskLabel(open.length)}
        </Button>
      )}
      {notes.length > 0 && (
        <BarButton label="Duplicate" onClick={onDuplicate}>
          <CopyPlus />
        </BarButton>
      )}
      <BarButton label="Delete" onClick={onRemove}>
        <Trash2 />
      </BarButton>
    </div>
  );
}
