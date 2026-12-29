const HOUR = 60 * 60 * 1000;
const PER_ADDRESS = 3;
const IN_TOTAL = 100;

export type EmailLimitAnswer = "ok" | "address" | "total";

// Anyone can ask for these emails, so nobody can use them to flood an inbox or the mail server.
export function createEmailLimit(now = Date.now) {
  let sent: { email: string; at: number }[] = [];

  return (email: string): EmailLimitAnswer => {
    sent = sent.filter(({ at }) => at > now() - HOUR);
    if (sent.length >= IN_TOTAL) {
      return "total";
    }
    if (sent.filter((one) => one.email === email).length >= PER_ADDRESS) {
      return "address";
    }
    sent.push({ email, at: now() });
    return "ok";
  };
}

export type EmailLimit = ReturnType<typeof createEmailLimit>;
