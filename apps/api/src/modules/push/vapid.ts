import { createECDH, hkdfSync } from "node:crypto";
import type { Env } from "../../config/env.js";

export interface Vapid {
  subject: string;
  publicKey: string;
  privateKey: string;
}

// Push services want to know who sends. They only take an https or mailto address.
function subjectOf(appUrl: string) {
  const { protocol, hostname, origin } = new URL(appUrl);
  if (protocol === "https:") {
    return origin;
  }
  return `mailto:devidian@${hostname}`;
}

// Made from the secret of the server, so there is no second key to set up or to lose.
export function createVapid({ AUTH_SECRET, APP_URL }: Pick<Env, "AUTH_SECRET" | "APP_URL">): Vapid {
  const privateKey = Buffer.from(hkdfSync("sha256", AUTH_SECRET, "", "devidian web push", 32));
  const pair = createECDH("prime256v1");
  pair.setPrivateKey(privateKey);
  return {
    subject: subjectOf(APP_URL),
    publicKey: pair.getPublicKey("base64url"),
    privateKey: privateKey.toString("base64url"),
  };
}
