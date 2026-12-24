import { strFromU8, unzipSync } from "fflate";
import { stylesIn } from "./number-formats.js";
import type { Workbook } from "./sheet.js";
import { readSheet, wordsIn } from "./xlsx-sheet.js";
import { all, first, isOn, parseXml } from "./xml.js";

// A small file can unpack to one that fills the memory.
const UNPACKED_MAX = 100 * 1024 * 1024;

function unpack(bytes: Uint8Array) {
  let total = 0;
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      if (!/\.(xml|rels)$/i.test(name)) {
        return false;
      }
      total += originalSize;
      if (total > UNPACKED_MAX) {
        throw new Error("Too large to show");
      }
      return true;
    },
  });
  return (path: string) => {
    const file = files[path];
    return file && parseXml(strFromU8(file));
  };
}

// The id a sheet has in the list of files, whatever prefix it is written with.
function relationOf(sheet: Element) {
  return [...sheet.attributes].find(({ localName, prefix }) => localName === "id" && prefix)?.value;
}

function pathFrom(target: string) {
  if (target.startsWith("/")) {
    return target.slice(1);
  }
  return `xl/${target}`;
}

export function openXlsx(bytes: Uint8Array): Workbook {
  const file = unpack(bytes);
  const workbook = file("xl/workbook.xml");
  if (!workbook) {
    throw new Error("Not a workbook");
  }
  const relations = all(file("xl/_rels/workbook.xml.rels"), "Relationship");
  const paths = new Map(
    relations.map((item) => [item.getAttribute("Id"), pathFrom(item.getAttribute("Target") ?? "")]),
  );
  const parts = {
    texts: all(file("xl/sharedStrings.xml"), "si").map(wordsIn),
    styles: stylesIn(file("xl/styles.xml")),
    epoch1904: isOn(first(workbook, "workbookPr"), "date1904"),
  };
  const sheets = all(first(workbook, "sheets"), "sheet").flatMap((sheet) => {
    const path = paths.get(relationOf(sheet) ?? "");
    // Hidden sheets stay hidden, and one with only a chart has no cells.
    if (sheet.hasAttribute("state") && sheet.getAttribute("state") !== "visible") {
      return [];
    }
    if (!path?.includes("worksheets/")) {
      return [];
    }
    return [{ name: sheet.getAttribute("name") ?? "", path }];
  });
  return {
    names: sheets.map(({ name }) => name),
    read: (index) => {
      const page = file(sheets[index]?.path ?? "");
      if (!page) {
        return { columns: [], rows: [], cut: false };
      }
      return readSheet(page, parts);
    },
  };
}
