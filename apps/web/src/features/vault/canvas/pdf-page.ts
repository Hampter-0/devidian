// A point is 1/72 inch, a pixel 1/96.
const POINTS = 0.75;

interface Picture {
  jpeg: ArrayBuffer;
  // In its own pixels.
  width: number;
  height: number;
}

// A document of one page that is as large as the picture on it.
export function pdfPage(picture: Picture, size: { width: number; height: number }) {
  const width = (size.width * POINTS).toFixed(2);
  const height = (size.height * POINTS).toFixed(2);
  const drawing = `q ${width} 0 0 ${height} 0 0 cm /Picture Do Q`;
  const image = [
    "/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",
    `/Width ${String(picture.width)} /Height ${String(picture.height)}`,
    `/Length ${String(picture.jpeg.byteLength)}`,
  ].join(" ");
  const objects: (string | ArrayBuffer)[][] = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 5 0 R /Resources << /XObject << /Picture 4 0 R >> >> >>`,
    ],
    [`<< ${image} >>\nstream\n`, picture.jpeg, "\nendstream"],
    [`<< /Length ${String(drawing.length)} >>\nstream\n${drawing}\nendstream`],
  ];

  const parts: (string | ArrayBuffer)[] = ["%PDF-1.4\n"];
  let at = "%PDF-1.4\n".length;
  const starts: number[] = [];
  const add = (part: string | ArrayBuffer) => {
    parts.push(part);
    if (typeof part === "string") {
      at += part.length;
      return;
    }
    at += part.byteLength;
  };
  objects.forEach((object, index) => {
    starts.push(at);
    add(`${String(index + 1)} 0 obj\n`);
    object.forEach(add);
    add("\nendobj\n");
  });
  const table = starts.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`).join("");
  const count = String(objects.length + 1);
  const end = String(at);
  add(`xref\n0 ${count}\n0000000000 65535 f \n${table}`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${end}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
