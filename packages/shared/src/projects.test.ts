import { describe, expect, it } from "vitest";
import { projectColorSchema, projectKeySchema, suggestProjectKey } from "./projects.js";

describe("suggestProjectKey", () => {
  it("uses initials for several words and the start of a single word", () => {
    expect(suggestProjectKey("Devidian")).toBe("DEV");
    expect(suggestProjectKey("Mobile app")).toBe("MA");
    expect(suggestProjectKey("ctrl alt elite")).toBe("CAE");
    expect(suggestProjectKey("2026 roadmap")).toBe("ROA");
    expect(suggestProjectKey("!!!")).toBe("");
  });
});

describe("projectKeySchema", () => {
  it("accepts short upper-case keys", () => {
    expect(projectKeySchema.parse("dev")).toBe("DEV");
    expect(projectKeySchema.safeParse("D").success).toBe(false);
    expect(projectKeySchema.safeParse("1AB").success).toBe(false);
    expect(projectKeySchema.safeParse("TOOLONG").success).toBe(false);
  });
});

describe("projectColorSchema", () => {
  it("accepts any six-digit hex colour and lowercases it", () => {
    expect(projectColorSchema.parse("#12AB34")).toBe("#12ab34");
    expect(projectColorSchema.safeParse("violet").success).toBe(false);
    expect(projectColorSchema.safeParse("#fff").success).toBe(false);
  });
});
