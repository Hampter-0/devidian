import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { csvRows, decodeText, openCsv } from "./csv.js";
import { formatted } from "./number-formats.js";
import { columnName, placeOf, type Sheet } from "./sheet.js";
import { openXlsx } from "./xlsx.js";

const RELATIONS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';

function workbook(sheets: string[], settings = "") {
  const list = sheets.map(
    (_, index) =>
      `<sheet name="Sheet ${String(index + 1)}" sheetId="${String(index + 1)}" r:id="r${String(index)}"/>`,
  );
  const relations = sheets.map(
    (_, index) => `<Relationship Id="r${String(index)}" Target="worksheets/${String(index)}.xml"/>`,
  );
  const files: Record<string, string> = {
    "xl/workbook.xml": `<workbook ${MAIN} xmlns:r="${RELATIONS}">${settings}<sheets>${list.join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships>${relations.join("")}</Relationships>`,
    "xl/sharedStrings.xml": `<sst ${MAIN}><si><t>Hay</t></si><si><r><t>Sun</t></r><r><t>flower</t></r><rPh><t>x</t></rPh></si></sst>`,
    "xl/styles.xml": `<styleSheet ${MAIN}><numFmts><numFmt numFmtId="164" formatCode="&quot;€&quot; #,##0.00"/></numFmts>
      <fonts><font/><font><b/></font></fonts>
      <cellXfs><xf numFmtId="0"/><xf numFmtId="164" fontId="1"/><xf numFmtId="14"/><xf numFmtId="9"/><xf><alignment horizontal="center"/></xf></cellXfs></styleSheet>`,
  };
  sheets.forEach((sheet, index) => {
    files[`xl/worksheets/${String(index)}.xml`] = `<worksheet ${MAIN}>${sheet}</worksheet>`;
  });
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])),
  );
}

const texts = ({ rows }: Sheet) => rows.map(({ cells }) => cells.map((cell) => cell?.text));

describe("a workbook", () => {
  it("shows values the way they are written in it", () => {
    const { names, read } = openXlsx(
      workbook([
        `<sheetData>
          <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
          <row r="3"><c r="A3" s="1"><v>1234.5</v></c><c r="B3" s="2"><v>46027</v></c>
            <c r="C3" s="3"><v>0.25</v></c><c r="D3" t="b"><v>1</v></c>
            <c r="E3" t="inlineStr"><is><t>Seeds</t></is></c><c r="F3" t="str"><f>A1</f><v>Hay</v></c>
            <c r="G3" t="e"><v>#DIV/0!</v></c><c r="H3" s="4"><f>SUM(A1:A2)</f></c></row>
        </sheetData>`,
        "<sheetData/>",
      ]),
    );
    expect(names).toEqual(["Sheet 1", "Sheet 2"]);
    const sheet = read(0);
    expect(texts(sheet)[0]?.slice(0, 2)).toEqual(["Hay", "Sunflower"]);
    expect(texts(sheet)[2]).toEqual([
      "€ 1,234.50",
      "5 Jan 2026",
      "25%",
      "TRUE",
      "Seeds",
      "Hay",
      "#DIV/0!",
      "=SUM(A1:A2)",
    ]);
    expect(sheet.rows[2]?.cells[0]).toMatchObject({ bold: true, align: "right" });
    expect(sheet.rows[2]?.cells[7]?.align).toBe("center");
    expect(read(1).rows).toEqual([]);
  });

  it("leaves out what is hidden and joins merged cells", () => {
    const { read } = openXlsx(
      workbook([
        `<cols><col min="2" max="2" width="10" hidden="1"/><col min="3" max="3" width="20"/></cols>
        <sheetData>
          <row r="1"><c r="A1"><v>1</v></c><c r="B1"><v>2</v></c><c r="D1"><v>4</v></c></row>
          <row r="2" hidden="1"><c r="A2"><v>5</v></c></row>
          <row r="3"><c r="A3"><v>6</v></c></row>
        </sheetData><mergeCells><mergeCell ref="A1:C3"/></mergeCells>`,
      ]),
    );
    const sheet = read(0);
    expect(sheet.columns.map(({ name }) => name)).toEqual(["A", "C", "D"]);
    expect(sheet.columns[1]?.width).toBe(152);
    expect(sheet.rows.map(({ number }) => number)).toEqual([1, 3]);
    expect(sheet.rows[0]?.cells[0]).toMatchObject({ text: "1", colSpan: 2, rowSpan: 2 });
    expect(texts(sheet)).toEqual([
      ["1", undefined, "4"],
      [undefined, undefined, ""],
    ]);
  });

  it("stops at a number of rows and columns", () => {
    const { read } = openXlsx(
      workbook([
        '<sheetData><row r="1"><c r="ZZ1"><v>1</v></c></row><row r="6000"><c r="A6000"><v>1</v></c></row></sheetData>',
      ]),
    );
    const sheet = read(0);
    expect(sheet.cut).toBe(true);
    expect(sheet.columns).toHaveLength(100);
    expect(sheet.rows).toHaveLength(1);
  });

  it("counts from 1904 when the file does", () => {
    const sheet = '<sheetData><row r="1"><c r="A1" s="2"><v>44565</v></c></row></sheetData>';
    const { read } = openXlsx(workbook([sheet], '<workbookPr date1904="1"/>'));
    expect(texts(read(0))).toEqual([["5 Jan 2026"]]);
  });

  it("refuses what isn't one", () => {
    expect(() => openXlsx(strToU8("hampter"))).toThrow();
    expect(() => openXlsx(zipSync({ "a.txt": strToU8("hampter") }))).toThrow();
    expect(formatted(5, '"', false)).toBe("5");
  });
});

describe("comma separated values", () => {
  it("finds the separator and reads quotes", () => {
    expect(csvRows('a,b\n"x, ""y""",2\r\n,\n')).toEqual([
      ["a", "b"],
      ['x, "y"', "2"],
      ["", ""],
    ]);
    expect(csvRows('"a,b";c\n1,5;2')).toEqual([
      ["a,b", "c"],
      ["1,5", "2"],
    ]);
    expect(csvRows('a\tb\n"two\nlines"\t1')[1]).toEqual(["two\nlines", "1"]);
  });

  it("reads other encodings", () => {
    expect(decodeText(new Uint8Array([0x43, 0x72, 0xe8, 0x6d, 0x65]))).toBe("Crème");
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x48, 0, 0x69, 0]))).toContain("Hi");
  });

  it("makes a sheet, also of uneven rows", () => {
    const sheet = openCsv(strToU8("\uFEFFName,Price\nHay\nSeeds,12.50")).read(0);
    expect(texts(sheet)).toEqual([
      ["Name", "Price"],
      ["Hay", ""],
      ["Seeds", "12.50"],
    ]);
    expect(sheet.rows[2]?.cells[1]?.align).toBe("right");
  });
});

describe("places in a sheet", () => {
  it("goes between letters and numbers", () => {
    expect([0, 25, 26, 701, 702].map(columnName)).toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
    expect(placeOf("AA10")).toEqual({ column: 26, row: 9 });
    expect(placeOf("hampter")).toBeUndefined();
  });
});
