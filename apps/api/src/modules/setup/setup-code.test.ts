import { describe, expect, it } from "vitest";
import { generateSetupCode, setupCodesMatch } from "./setup-code.js";

describe("setup code", () => {
  it("generates readable codes in three groups", () => {
    expect(generateSetupCode()).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  it("matches regardless of case and surrounding spaces", () => {
    expect(setupCodesMatch("ABCD-EFGH-JKMN", "  abcd-efgh-jkmn ")).toBe(true);
    expect(setupCodesMatch("ABCD-EFGH-JKMN", "ABCD-EFGH-JKMP")).toBe(false);
    expect(setupCodesMatch("ABCD-EFGH-JKMN", "ABCD")).toBe(false);
  });
});
