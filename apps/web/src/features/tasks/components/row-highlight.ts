// Cells keep inside the row, or the name cell covers the line under it.
export const ROW_SIZE = "h-9 grid-rows-[100%]";
export const ROW_HEIGHT = 36;

// A row's colour is solid and shared with its name cell, which slides over the other cells.
export const ROW_HOVER =
  "bg-(--row) [--row:var(--color-bg)] hover:[--row:color-mix(in_oklab,var(--color-panel-raised)_60%,var(--color-bg))]";
export const ROW_SELECTED =
  "[--row:color-mix(in_oklab,var(--color-obsidian-500)_15%,var(--color-bg))] hover:[--row:color-mix(in_oklab,var(--color-obsidian-500)_15%,var(--color-bg))]";

// The name stays in view when the list scrolls sideways. It also covers the margin on the left,
// behind the drag grip.
export const NAME_CELL =
  "bg-[var(--row,var(--color-bg))] before:absolute before:inset-y-0 before:-left-6 before:w-6 before:bg-[var(--row,var(--color-bg))] md:sticky md:left-6 md:z-10";
