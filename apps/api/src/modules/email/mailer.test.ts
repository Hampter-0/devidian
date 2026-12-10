import { describe, expect, it } from "vitest";
import { smtpTransportOptions } from "./mailer.js";

describe("smtpTransportOptions", () => {
  it("uses TLS on port 465 and STARTTLS elsewhere unless told otherwise", () => {
    expect(smtpTransportOptions({ host: "mail.example.com", port: 465 }).secure).toBe(true);
    expect(smtpTransportOptions({ host: "mail.example.com", port: 587 }).secure).toBe(false);
    expect(
      smtpTransportOptions({ host: "mail.example.com", port: 2525, secure: true }).secure,
    ).toBe(true);
  });

  it("only logs in when a user is set", () => {
    const withUser = smtpTransportOptions({
      host: "mail.example.com",
      port: 587,
      user: "noreply@example.com",
      password: "p@ss:word/#1",
    });

    expect(withUser.auth).toEqual({ user: "noreply@example.com", pass: "p@ss:word/#1" });
    expect(smtpTransportOptions({ host: "localhost", port: 1025 }).auth).toBeUndefined();
  });
});
