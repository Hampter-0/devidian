import { describe, expect, it } from "vitest";
import { resetPasswordEmail } from "./reset-password.js";

const brand = { name: "Company", appUrl: "https://devidian.example.com" };

describe("email templates", () => {
  it("escapes names so they can't inject HTML", () => {
    const email = resetPasswordEmail({
      brand: { ...brand, name: "<b>Evil</b>" },
      to: "jane@example.com",
      name: "<script>alert(1)</script>",
      url: "https://devidian.example.com/reset-password?token=abc",
      expiresInMinutes: 60,
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).not.toContain("<b>Evil</b>");
  });

  it("shows the logo when there is one and the name otherwise", () => {
    const input = {
      to: "jane@example.com",
      name: "Jane Doe",
      url: "https://devidian.example.com/reset-password?token=abc",
      expiresInMinutes: 60,
    };

    const withLogo = resetPasswordEmail({
      ...input,
      brand: { ...brand, logoUrl: "https://devidian.example.com/email-logo.png" },
    });
    const withoutLogo = resetPasswordEmail({ ...input, brand });

    expect(withLogo.html).toContain('src="https://devidian.example.com/email-logo.png"');
    expect(withoutLogo.html).not.toContain("<img");
    expect(withoutLogo.text).toContain("expires in 60 minutes");
  });
});
