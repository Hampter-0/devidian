import { describe, expect, it } from "vitest";
import { admitsEmail, updateRegistrationSchema } from "./registration.js";

describe("who may register", () => {
  it("is nobody while it is closed", () => {
    expect(admitsEmail({ open: false, domains: [] }, "jane@example.com")).toBe(false);
    expect(admitsEmail({ open: false, domains: ["example.com"] }, "jane@example.com")).toBe(false);
  });

  it("can be limited to exact domains", () => {
    const registration = { open: true, domains: ["example.com"] };
    const emails = [
      "jane@example.com",
      "Jane@EXAMPLE.com",
      "jane@mail.example.com",
      "jane@notexample.com",
      "jane@example.com.example.org",
    ];

    expect(emails.map((email) => admitsEmail(registration, email))).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(admitsEmail({ open: true, domains: [] }, "jack@example.org")).toBe(true);
  });

  it("takes domains the way people type them", () => {
    const parse = (domain: string) =>
      updateRegistrationSchema.safeParse({ open: true, domains: [domain] });

    expect(parse(" @Example.com ").data?.domains).toEqual(["example.com"]);
    for (const wrong of ["", "example", "jane@example.com", "https://example.com", "-a.com"]) {
      expect(parse(wrong).success).toBe(false);
    }
  });
});
