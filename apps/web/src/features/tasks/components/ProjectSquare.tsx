// A project's colour; the small square sets projects apart from labels, which are filled pills.
export function ProjectSquare({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="size-3 shrink-0 rounded-[3px]"
      style={{ backgroundColor: color }}
    />
  );
}
