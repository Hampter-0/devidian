import { describe, expect, it } from "vitest";
import { attachmentIdsIn, attachmentPath, withAttachmentIds } from "./attachments.js";
import { fileSize, fileType } from "./files.js";

const ONE = "00000000-0000-4000-8000-000000000001";
const TWO = "00000000-0000-4000-8000-000000000002";

describe("fileType", () => {
  it("goes by the end of the name", () => {
    expect(fileType("hampter.PNG")).toMatchObject({ kind: "image", mimeType: "image/png" });
    expect(fileType("manual.v2.pdf").kind).toBe("pdf");
    expect(fileType("costs.xlsx").kind).toBe("sheet");
    expect(fileType("seeds.csv")).toMatchObject({ kind: "sheet", mimeType: "text/plain" });
    expect(fileType("photos.zip").label).toBe("ZIP file");
    expect(fileType("cage.stl").label).toBe("STL file");
    expect(fileType("README").label).toBe("File");
  });

  it("never lets a page run", () => {
    expect(fileType("page.html").mimeType).toBe("text/plain");
    expect(fileType("page.xhtml").mimeType).toBe("application/octet-stream");
  });
});

describe("fileSize", () => {
  it("picks a unit that reads well", () => {
    expect(fileSize(0)).toBe("0 KB");
    expect(fileSize(19)).toBe("1 KB");
    expect(fileSize(53_458)).toBe("53 KB");
    expect(fileSize(2.5 * 1024 * 1024)).toBe("2.5 MB");
    expect(fileSize(100 * 1024 * 1024)).toBe("100 MB");
  });
});

describe("images in a text", () => {
  it("finds and replaces them", () => {
    const text = `Look: ![hampter](${attachmentPath(ONE)})`;
    expect(attachmentIdsIn(text + text)).toEqual([ONE]);
    expect(withAttachmentIds(text, new Map([[ONE, TWO]]))).toContain(attachmentPath(TWO));
  });
});
