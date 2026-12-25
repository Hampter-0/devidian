import type { StickyColor } from "@devidian/shared";
import type { ComponentProps } from "react";

const NAMES: Partial<Record<string, string>> = {
  yellow: "Yellow",
  pink: "Pink",
  blue: "Blue",
  green: "Green",
  orange: "Orange",
  purple: "Purple",
};

export function colorName({ id, name, color }: StickyColor) {
  return name || (NAMES[id] ?? color);
}

type ColorSwatchProps = Omit<ComponentProps<"button">, "color"> & {
  color: StickyColor;
  label: string;
};

// A small pad of notes in one colour.
export function ColorSwatch({ color, label, ...props }: ColorSwatchProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="size-8 shrink-0 cursor-pointer rounded-sm rounded-br-xl shadow-md shadow-black/40 transition-transform hover:-translate-y-0.5 hover:-rotate-3 aria-pressed:ring-2 aria-pressed:ring-obsidian-500 aria-pressed:ring-offset-2 aria-pressed:ring-offset-panel"
      style={{ backgroundColor: color.color }}
      {...props}
    />
  );
}
