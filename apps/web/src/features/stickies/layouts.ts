import type { StickyLayout } from "@devidian/shared";

export const LAYOUTS: { value: StickyLayout; label: string; description: string }[] = [
  { value: "blank", label: "Brainstorm", description: "An empty board" },
  { value: "retro", label: "Retro", description: "Went well, Could be better and Actions" },
  { value: "planning", label: "Planning", description: "Now, Next and Later" },
];

export function layoutLabel(layout: StickyLayout) {
  return LAYOUTS.find(({ value }) => value === layout)?.label ?? "";
}
