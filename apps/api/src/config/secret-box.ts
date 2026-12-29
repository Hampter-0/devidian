import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

export interface SecretBox {
  lock: (text: string) => string;
  // Throws when it was locked with another AUTH_SECRET.
  open: (locked: string) => string;
}

const IV_BYTES = 12;
const TAG_BYTES = 16;

// Keeps keys of other services out of reach of whoever only has the database or a backup of it.
export function createSecretBox(authSecret: string): SecretBox {
  const key = Buffer.from(hkdfSync("sha256", authSecret, "", "devidian stored secrets", 32));
  return {
    lock: (text) => {
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const locked = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), locked]).toString("base64");
    },
    open: (locked) => {
      const bytes = Buffer.from(locked, "base64");
      const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, IV_BYTES), {
        authTagLength: TAG_BYTES,
      });
      decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
      const rest = bytes.subarray(IV_BYTES + TAG_BYTES);
      return Buffer.concat([decipher.update(rest), decipher.final()]).toString("utf8");
    },
  };
}
