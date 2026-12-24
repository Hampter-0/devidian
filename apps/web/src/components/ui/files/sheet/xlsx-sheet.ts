import { formatted, type CellStyle } from "./number-formats.js";
import {
  columnName,
  COLUMNS_MAX,
  placeOf,
  ROWS_MAX,
  textCell,
  type Place,
  type Sheet,
  type SheetCell,
} from "./sheet.js";
import { all, first, isOn, numberOf } from "./xml.js";

export interface SheetParts {
  // The texts of all cells, which name them by number.
  texts: string[];
  styles: CellStyle[];
  // Whether days are counted from 1904, as old Macs did.
  epoch1904: boolean;
}

interface Merge {
  from: Place;
  to: Place;
}

// The words in an element, without the reading aids of Japanese ones.
export function wordsIn(element: Element | undefined) {
  return all(element, "t")
    .filter((words) => words.parentElement?.localName !== "rPh")
    .map(({ textContent }) => textContent)
    .join("");
}

const NO_STYLE: CellStyle = { pattern: "General", bold: false };

function cellFrom(element: Element, { texts, styles, epoch1904 }: SheetParts): SheetCell {
  const style = styles[numberOf(element, "s") ?? 0] ?? NO_STYLE;
  const value = first(element, "v")?.textContent ?? "";
  const cell = { ...textCell(value), bold: style.bold, align: style.align ?? "left" };
  const number = { ...cell, align: style.align ?? "right" };
  switch (element.getAttribute("t")) {
    case "s":
      return { ...cell, text: texts[Number(value)] ?? "" };
    case "inlineStr":
      return { ...cell, text: wordsIn(first(element, "is")) };
    case "b":
      return { ...cell, text: String(value === "1").toUpperCase(), align: style.align ?? "center" };
    case "str":
    case "e":
      return cell;
    case "d":
      return number;
    default:
      break;
  }
  if (value === "") {
    // Some programs save a formula without what comes out of it.
    const formula = first(element, "f")?.textContent;
    return { ...cell, text: (formula && `=${formula}`) ?? "" };
  }
  return { ...number, text: formatted(Number(value), style.pattern, epoch1904) };
}

function mergesIn(sheet: Document): Merge[] {
  return all(sheet, "mergeCell").flatMap((merge) => {
    const [start = "", end = ""] = (merge.getAttribute("ref") ?? "").split(":");
    const [from, to] = [placeOf(start), placeOf(end)];
    if (!from || !to) {
      return [];
    }
    return [{ from, to }];
  });
}

interface Columns {
  widths: number[];
  hidden: Set<number>;
}

// One element is about a range of columns.
function readColumn(column: Element, { widths, hidden }: Columns, usual: number) {
  const last = Math.min(numberOf(column, "max") ?? 0, COLUMNS_MAX);
  for (let index = (numberOf(column, "min") ?? 1) - 1; index < last; index += 1) {
    widths[index] = numberOf(column, "width") ?? usual;
    if (isOn(column, "hidden")) {
      hidden.add(index);
    }
  }
}

function columnsIn(sheet: Document) {
  const usual = numberOf(first(sheet, "sheetFormatPr"), "defaultColWidth") ?? 9;
  const widths = Array.from({ length: COLUMNS_MAX }, () => usual);
  const hidden = new Set<number>();
  for (const column of all(first(sheet, "cols"), "col")) {
    readColumn(column, { widths, hidden }, usual);
  }
  // Widths are in characters.
  return { hidden, widths: widths.map((width) => Math.round(width * 7 + 12)) };
}

// The cells of a row that have something in them.
function readRow(element: Element, parts: SheetParts) {
  const cells = new Map<number, SheetCell>();
  let column = -1;
  for (const item of all(element, "c")) {
    column = placeOf(item.getAttribute("r") ?? "")?.column ?? column + 1;
    const cell = cellFrom(item, parts);
    if (cell.text !== "") {
      cells.set(column, cell);
    }
  }
  return cells;
}

function readCells(sheet: Document, parts: SheetParts) {
  const rows = new Map<number, Map<number, SheetCell>>();
  const hidden = new Set<number>();
  let [lastRow, lastColumn, cut] = [-1, -1, false];
  let next = 0;
  for (const element of all(first(sheet, "sheetData"), "row")) {
    const row = (numberOf(element, "r") ?? next + 1) - 1;
    next = row + 1;
    if (row >= ROWS_MAX) {
      cut = true;
      break;
    }
    if (isOn(element, "hidden")) {
      hidden.add(row);
    }
    const cells = readRow(element, parts);
    rows.set(row, cells);
    if (cells.size > 0) {
      lastRow = row;
      lastColumn = Math.max(lastColumn, ...cells.keys());
    }
  }
  cut ||= lastColumn >= COLUMNS_MAX;
  return { rows, hidden, lastRow, lastColumn: Math.min(lastColumn, COLUMNS_MAX - 1), cut };
}

function visible(last: number, hidden: Set<number>) {
  return Array.from({ length: last + 1 }, (_, index) => index).filter(
    (index) => !hidden.has(index),
  );
}

const within = (indexes: number[], from: number, to: number) =>
  indexes.filter((index) => index >= from && index <= to);

const keyOf = (row: number, column: number) => `${String(row)}:${String(column)}`;

// The first cell of merged ones grows; the others go.
function spansOf(merges: Merge[], rows: number[], columns: number[]) {
  const spans = new Map<string, Pick<SheetCell, "colSpan" | "rowSpan">>();
  const covered = new Set<string>();
  for (const { from, to } of merges) {
    const [down, across] = [
      within(rows, from.row, to.row),
      within(columns, from.column, to.column),
    ];
    const keys = down.flatMap((row) => across.map((column) => keyOf(row, column)));
    const [corner, ...rest] = keys;
    if (corner) {
      spans.set(corner, { colSpan: across.length, rowSpan: down.length });
      rest.forEach((key) => covered.add(key));
    }
  }
  return { spans, covered };
}

export function readSheet(sheet: Document, parts: SheetParts): Sheet {
  const cells = readCells(sheet, parts);
  const { widths, hidden } = columnsIn(sheet);
  const rows = visible(cells.lastRow, cells.hidden);
  const columns = visible(cells.lastColumn, hidden);
  const { spans, covered } = spansOf(mergesIn(sheet), rows, columns);
  return {
    columns: columns.map((column) => ({ name: columnName(column), width: widths[column] ?? 75 })),
    rows: rows.map((row) => ({
      number: row + 1,
      cells: columns.map((column) => {
        const key = keyOf(row, column);
        if (covered.has(key)) {
          return undefined;
        }
        return { ...(cells.rows.get(row)?.get(column) ?? textCell("")), ...spans.get(key) };
      }),
    })),
    cut: cells.cut,
  };
}
