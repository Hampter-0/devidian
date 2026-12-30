import type { CSSProperties } from "react";
import { fieldIdOf, type Column, type ListColumn } from "../use-list-options.js";

type Screen = "sm" | "md" | "xl";

// Narrow screens leave out columns that are also in the task's panel: phones keep only the
// due date, smaller laptops drop the priority and who can see the task.
const COLUMNS: Record<ListColumn, { width: string; from: Screen }> = {
  assignees: { width: "9rem", from: "md" },
  due: { width: "10rem", from: "sm" },
  collaborators: { width: "9rem", from: "md" },
  priority: { width: "8rem", from: "xl" },
  estimate: { width: "7rem", from: "md" },
  labels: { width: "11rem", from: "md" },
  projects: { width: "10rem", from: "md" },
  visibility: { width: "9rem", from: "xl" },
};

// Custom fields show from smaller laptops up, like the assignees.
const FIELD_COLUMN = { width: "10rem", from: "md" as Screen };

function infoOf(column: Column) {
  if (fieldIdOf(column)) {
    return FIELD_COLUMN;
  }
  return COLUMNS[column as ListColumn];
}

const SCREENS: Screen[] = ["sm", "md", "xl"];

const CELL_SHOWN: Record<Screen, string> = {
  sm: "flex",
  md: "hidden md:flex",
  xl: "hidden xl:flex",
};

function widthOn(column: Column, screen: Screen) {
  if (screen === "sm") {
    return "clamp(6rem, 24vw, 10rem)";
  }
  return infoOf(column).width;
}

function widthsOn(columns: Column[], screen: Screen) {
  const upTo = SCREENS.slice(0, SCREENS.indexOf(screen) + 1);
  const widths = columns
    .filter((column) => upTo.includes(infoOf(column).from))
    .map((column) => widthOn(column, screen));
  // The empty column on the right leaves room past the last cell, except on phones.
  if (screen !== "sm") {
    widths.push("4rem");
  }
  return widths;
}

function template(columns: Column[], screen: Screen) {
  return ["minmax(0,1fr)", ...widthsOn(columns, screen)].join(" ");
}

// The name keeps this much room; past that the list scrolls sideways instead.
const NAME_WIDTH = 26;
// The list's margin on both sides.
const MARGINS = 3;

function minWidth(columns: Column[], screen: Screen) {
  const rems = widthsOn(columns, screen).map((width) => Number.parseFloat(width));
  const total = rems.reduce((sum, width) => sum + width, NAME_WIDTH + MARGINS);
  return `${String(total)}rem`;
}

// For the element around the header and the rows, which the page scrolls sideways.
export function listWidthOf(columns: Column[]): { className: string; style: CSSProperties } {
  return {
    className: "md:min-w-(--list-md) xl:min-w-(--list-xl)",
    style: {
      "--list-md": minWidth(columns, "md"),
      "--list-xl": minWidth(columns, "xl"),
    } as CSSProperties,
  };
}

// Shared by the header and every row, so the columns and their dividers line up.
export function gridOf(columns: Column[]): { className: string; style: CSSProperties } {
  return {
    className:
      "grid grid-cols-(--cols-sm) md:grid-cols-(--cols-md) xl:grid-cols-(--cols-xl) divide-x divide-border border-b border-border",
    style: {
      "--cols-sm": template(columns, "sm"),
      "--cols-md": template(columns, "md"),
      "--cols-xl": template(columns, "xl"),
    } as CSSProperties,
  };
}

// The classes that hide a cell on screens too narrow for its column.
export function cellShown(column: Column) {
  return CELL_SHOWN[infoOf(column).from];
}
