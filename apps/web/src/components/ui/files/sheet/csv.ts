import { COLUMNS_MAX, columnName, ROWS_MAX, textCell, type Sheet, type Workbook } from "./sheet.js";

const NUMBER = /^[-+]?[€$£]?\s?\d[\d.,\s]*%?$/;

// Spreadsheet programs don't always save as UTF-8.
export function decodeText(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

// The one that is most on the first line, outside of quotes.
function separatorOf(text: string) {
  const line = text.replace(/"[^"]*"/g, "").split(/\r?\n/, 1)[0] ?? "";
  const count = (separator: string) => line.split(separator).length;
  const [first = ","] = [",", ";", "\t", "|"].sort((a, b) => count(b) - count(a));
  return first;
}

export function csvRows(text: string, most = Infinity) {
  const separator = separatorOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  function endValue() {
    row.push(value);
    value = "";
  }

  for (let at = 0; at < text.length && rows.length < most; at += 1) {
    const character = text.charAt(at);
    const isQuote = character === '"';
    if (quoted && isQuote && text.charAt(at + 1) === '"') {
      value += '"';
      at += 1;
    } else if (isQuote && (quoted || value === "")) {
      quoted = !quoted;
    } else if (quoted) {
      value += character;
    } else if (character === separator) {
      endValue();
    } else if (character === "\n") {
      endValue();
      rows.push(row);
      row = [];
    } else if (character !== "\r") {
      value += character;
    }
  }
  if ((value !== "" || row.length > 0) && rows.length < most) {
    endValue();
    rows.push(row);
  }
  return rows;
}

function widthOf(rows: string[][], column: number) {
  const longest = Math.max(...rows.slice(0, 200).map((row) => row[column]?.length ?? 0));
  return Math.min(Math.max(longest * 8 + 20, 64), 360);
}

function read(text: string): Sheet {
  const rows = csvRows(text, ROWS_MAX + 1);
  const widest = rows.reduce((most, row) => Math.max(most, row.length), 0);
  const count = Math.min(widest, COLUMNS_MAX);
  const columns = Array.from({ length: count }, (_, index) => ({
    name: columnName(index),
    width: widthOf(rows, index),
  }));
  return {
    columns,
    rows: rows.slice(0, ROWS_MAX).map((row, index) => ({
      number: index + 1,
      cells: columns.map((_, column) => {
        const cell = textCell(row[column] ?? "");
        if (NUMBER.test(cell.text)) {
          return { ...cell, align: "right" };
        }
        return cell;
      }),
    })),
    cut: rows.length > ROWS_MAX || widest > COLUMNS_MAX,
  };
}

export function openCsv(bytes: Uint8Array): Workbook {
  return { names: [], read: () => read(decodeText(bytes).replace(/^\uFEFF/, "")) };
}
