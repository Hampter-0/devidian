export type Align = "left" | "center" | "right";

export interface SheetCell {
  text: string;
  bold: boolean;
  align: Align;
  colSpan: number;
  rowSpan: number;
}

export interface SheetRow {
  number: number;
  // Undefined where another cell reaches over this place.
  cells: (SheetCell | undefined)[];
}

export interface Sheet {
  columns: { name: string; width: number }[];
  rows: SheetRow[];
  // Whether there is more than fits here.
  cut: boolean;
}

// The sheets of a file, each read when it is asked for.
export interface Workbook {
  // Empty for a file that is a single sheet without a name.
  names: string[];
  read: (index: number) => Sheet;
}

// More than this would make the page slow.
export const ROWS_MAX = 5000;
export const COLUMNS_MAX = 100;

export function textCell(text: string): SheetCell {
  return { text, bold: false, align: "left", colSpan: 1, rowSpan: 1 };
}

// 0 is A, 25 is Z and 26 is AA.
export function columnName(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  if (index < 26) {
    return letter;
  }
  return columnName(Math.floor(index / 26) - 1) + letter;
}

export interface Place {
  column: number;
  row: number;
}

// B3 is column 1 of row 2.
export function placeOf(reference: string): Place | undefined {
  const [, letters, digits] = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(reference) ?? [];
  if (!letters || !digits) {
    return undefined;
  }
  const column = Array.from(letters).reduce(
    (sum, letter) => sum * 26 + letter.charCodeAt(0) - 64,
    0,
  );
  return { column: column - 1, row: Number(digits) - 1 };
}
