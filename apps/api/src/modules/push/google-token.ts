import { createSign } from "node:crypto";
import { z } from "zod";
import type { ServiceAccount } from "../../config/firebase-env.js";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const HOUR = 60 * 60;
// Renewed a bit early, so it can't run out on the way.
const SPARE = 5 * 60;
const TIMEOUT = 10_000;

const answerSchema = z.object({ access_token: z.string(), expires_in: z.number() });

const encoded = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function signedRequest({ email, privateKey }: ServiceAccount, now: number) {
  const header = encoded({ alg: "RS256", typ: "JWT" });
  const claims = encoded({ iss: email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + HOUR });
  const text = `${header}.${claims}`;
  return `${text}.${createSign("RSA-SHA256").update(text).sign(privateKey, "base64url")}`;
}

// Gives a token to send messages with, and keeps it for as long as it works.
export function createGoogleToken(account: ServiceAccount) {
  let current: { value: Promise<string>; until: number } | undefined;

  async function ask(now: number) {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: signedRequest(account, now),
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!response.ok) {
      throw new Error(`Google refused the Firebase service account (${String(response.status)})`);
    }
    return answerSchema.parse(await response.json());
  }

  return () => {
    const now = Math.floor(Date.now() / 1000);
    if (current && now < current.until) {
      return current.value;
    }
    const asked = ask(now);
    const fresh = {
      value: asked.then(({ access_token }) => access_token),
      until: now + HOUR - SPARE,
    };
    current = fresh;
    asked.then(
      ({ expires_in }) => {
        fresh.until = now + expires_in - SPARE;
      },
      () => {
        if (current === fresh) {
          current = undefined;
        }
      },
    );
    return fresh.value;
  };
}
