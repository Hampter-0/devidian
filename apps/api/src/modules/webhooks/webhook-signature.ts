import { createHmac, randomBytes } from "node:crypto";

const PREFIX = "whsec_";

export function newSecret() {
  return `${PREFIX}${randomBytes(32).toString("base64")}`;
}

// The way of standardwebhooks.com, which has code to check it for most languages.
export function signedHeaders(secret: string, id: string, body: string, now: Date) {
  const timestamp = String(Math.floor(now.getTime() / 1000));
  const signature = createHmac("sha256", Buffer.from(secret.slice(PREFIX.length), "base64"))
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return {
    "webhook-id": id,
    "webhook-timestamp": timestamp,
    "webhook-signature": `v1,${signature}`,
  };
}
