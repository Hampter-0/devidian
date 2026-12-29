import { describe, expect, it } from "vitest";
import { createSecretBox } from "./secret-box.js";

const box = createSecretBox("a-secret-that-is-at-least-32-characters");

describe("secret box", () => {
  it("gives back what was locked in it", () => {
    const locked = box.lock("glpat-hampter");

    expect(locked).not.toContain("hampter");
    expect(box.open(locked)).toBe("glpat-hampter");
  });

  it("locks the same thing differently every time", () => {
    expect(box.lock("seeds")).not.toBe(box.lock("seeds"));
  });

  it("doesn't open with another secret, or after someone changed it", () => {
    const locked = box.lock("seeds");
    const changed = Buffer.from(locked, "base64");
    changed.writeUInt8(changed.readUInt8(changed.length - 1) ^ 1, changed.length - 1);

    expect(() => createSecretBox("another-secret-of-32-characters-long").open(locked)).toThrow();
    expect(() => box.open(changed.toString("base64"))).toThrow();
  });
});
