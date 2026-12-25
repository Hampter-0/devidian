import type { CanvasColor } from "@devidian/shared";
import { hexOf } from "./canvas-colors.js";

// Null for no colour at all, which shows as a ring.
export function ColorDot({ color }: { color: CanvasColor | null }) {
  if (color === null) {
    return <span className="size-4 rounded-full border border-text-muted" />;
  }
  return (
    <span
      className="size-4 rounded-full border border-white/25"
      style={{ backgroundColor: hexOf(color) }}
    />
  );
}
