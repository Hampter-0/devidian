// The line that shows where a dragged task or section will land.
export function DropLine() {
  return (
    <div aria-hidden className="relative h-0">
      <span className="absolute inset-x-0 -top-px z-10 h-0.5 rounded-full bg-obsidian-500" />
    </div>
  );
}
