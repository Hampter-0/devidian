import type { CanvasColor } from "@devidian/shared";

export const HEX: Record<CanvasColor, string> = {
  gray: "#a3a3a3",
  purple: "#7c5cff",
  blue: "#3b82f6",
  cyan: "#06b6d4",
  green: "#22c55e",
  yellow: "#eab308",
  orange: "#f97316",
  red: "#ef4444",
  pink: "#ec4899",
};

// The same colour, see-through.
export const tint = (color: CanvasColor, percent: number) =>
  `color-mix(in srgb, ${HEX[color]} ${String(percent)}%, #212121)`;
