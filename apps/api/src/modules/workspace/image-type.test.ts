import { describe, expect, it } from "vitest";
import { detectImageType } from "./image-type.js";

describe("detectImageType", () => {
  it("recognises images by their content", () => {
    expect(detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d]))?.extension).toBe("png");
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe("jpg");
    expect(detectImageType(Buffer.from("RIFF0000WEBPVP8 "))?.extension).toBe("webp");
    expect(detectImageType(Buffer.from('<?xml version="1.0"?>\n<svg></svg>'))?.extension).toBe(
      "svg",
    );
  });

  it("rejects anything else", () => {
    expect(detectImageType(Buffer.from("<html><script></script></html>"))).toBeUndefined();
    expect(detectImageType(Buffer.from("plain text"))).toBeUndefined();
  });
});
