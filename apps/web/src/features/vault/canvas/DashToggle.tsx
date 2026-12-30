import { StrokePreview } from "./StrokePreview.js";

interface DashToggleProps {
  dashed: boolean;
  onChange: (dashed: boolean) => void;
}

export function DashToggle({ dashed, onChange }: DashToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={dashed}
      className="flex h-8 cursor-pointer items-center justify-between gap-3 rounded px-2 text-sm hover:bg-border/70 aria-pressed:bg-obsidian-500 aria-pressed:text-on-accent"
      onClick={() => {
        onChange(!dashed);
      }}
    >
      Dashed
      <StrokePreview dashed />
    </button>
  );
}
