import { format } from "numfmt";
import type { Align } from "./sheet.js";
import { all, first, numberOf } from "./xml.js";

// The formats a file only names by number.
const BUILT_IN: Record<number, string> = {
  1: "0",
  2: "0.00",
  3: "#,##0",
  4: "#,##0.00",
  5: "$#,##0;-$#,##0",
  6: "$#,##0;[Red]-$#,##0",
  7: "$#,##0.00;-$#,##0.00",
  8: "$#,##0.00;[Red]-$#,##0.00",
  9: "0%",
  10: "0.00%",
  11: "0.00E+00",
  12: "# ?/?",
  13: "# ??/??",
  // Written by the country of the reader; this one reads the same everywhere.
  14: "d mmm yyyy",
  15: "d-mmm-yy",
  16: "d-mmm",
  17: "mmm-yy",
  18: "h:mm AM/PM",
  19: "h:mm:ss AM/PM",
  20: "h:mm",
  21: "h:mm:ss",
  22: "d mmm yyyy h:mm",
  37: "#,##0;-#,##0",
  38: "#,##0;[Red]-#,##0",
  39: "#,##0.00;-#,##0.00",
  40: "#,##0.00;[Red]-#,##0.00",
  44: '_($* #,##0.00_);_($* -#,##0.00_);_($* "-"??_);_(@_)',
  45: "mm:ss",
  46: "[h]:mm:ss",
  47: "mm:ss.0",
  48: "##0.0E+0",
  49: "@",
};

export interface CellStyle {
  pattern: string;
  bold: boolean;
  // Left out when it goes by what is in the cell.
  align?: Align;
}

function isBold(font: Element | undefined) {
  const bold = first(font, "b");
  return bold !== undefined && !["0", "false"].includes(bold.getAttribute("val") ?? "");
}

function alignOf(style: Element) {
  const chosen = first(style, "alignment")?.getAttribute("horizontal");
  if (chosen === "centerContinuous") {
    return "center";
  }
  return (["left", "center", "right"] as const).find((align) => align === chosen);
}

export function stylesIn(styles: Document | undefined): CellStyle[] {
  const patterns = new Map(
    all(first(styles, "numFmts"), "numFmt").map((item) => [
      numberOf(item, "numFmtId"),
      item.getAttribute("formatCode") ?? "General",
    ]),
  );
  const fonts = all(first(styles, "fonts"), "font").map(isBold);
  return all(first(styles, "cellXfs"), "xf").map((style) => {
    const id = numberOf(style, "numFmtId") ?? 0;
    return {
      pattern: patterns.get(id) ?? BUILT_IN[id] ?? "General",
      bold: fonts[numberOf(style, "fontId") ?? 0] ?? false,
      align: alignOf(style),
    };
  });
}

export function formatted(value: number, pattern: string, epoch1904: boolean) {
  try {
    return format(pattern, value, { epoch1904, nbsp: false }).trim();
  } catch {
    return String(value);
  }
}
