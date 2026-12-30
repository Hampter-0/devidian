import { expect, it } from "vitest";
import { pdfPage } from "./pdf-page.js";

it("says where each part of the document starts", async () => {
  const jpeg = new Uint8Array([1, 2, 3, 4]).buffer;
  const page = pdfPage({ jpeg, width: 20, height: 10 }, { width: 100, height: 50 });
  const bytes = new Uint8Array(await page.arrayBuffer());
  const text = String.fromCharCode(...bytes);
  expect(text).toContain("/MediaBox [0 0 75.00 37.50]");
  expect(text).toContain("/Width 20 /Height 10 /Length 4");
  const starts = [...text.matchAll(/^(\d{10}) 00000 n/gm)].map(([, at]) => Number(at));
  expect(starts.map((at) => text.slice(at, at + 7))).toEqual(
    [1, 2, 3, 4, 5].map((id) => `${String(id)} 0 obj`),
  );
  const table = Number(/startxref\n(\d+)/.exec(text)?.[1]);
  expect(text.slice(table, table + 4)).toBe("xref");
});
