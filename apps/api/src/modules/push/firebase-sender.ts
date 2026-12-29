import type { AppDevice, PushMessage } from "@devidian/shared";
import { z } from "zod";
import type { ServiceAccount } from "../../config/firebase-env.js";
import { createGoogleToken } from "./google-token.js";
import type { PushResult } from "./push-sender.js";

const DAY = "86400s";
const TIMEOUT = 10_000;
// The app was removed, or belongs to another Firebase project.
const GONE = ["UNREGISTERED", "SENDER_ID_MISMATCH"];

const failureSchema = z.object({
  error: z.object({
    details: z.array(z.object({ errorCode: z.string().optional() })).default([]),
  }),
});

function firebaseMessage(token: string, { title, body, path, tag }: PushMessage) {
  return {
    message: {
      token,
      notification: { title, body },
      data: { path, tag },
      android: { priority: "HIGH", ttl: DAY, notification: { tag } },
    },
  };
}

async function isGone(response: Response) {
  const failure = failureSchema.safeParse(await response.json().catch(() => undefined));
  return (
    failure.success &&
    failure.data.error.details.some(({ errorCode }) => errorCode && GONE.includes(errorCode))
  );
}

export function createSendToApp(account: ServiceAccount) {
  const googleToken = createGoogleToken(account);
  const url = `https://fcm.googleapis.com/v1/projects/${account.projectId}/messages:send`;

  return async ({ token }: AppDevice, message: PushMessage): Promise<PushResult> => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${await googleToken()}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(firebaseMessage(token, message)),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (response.ok) {
      return "sent";
    }
    if (await isGone(response)) {
      return "gone";
    }
    throw new Error(`Firebase answered with ${String(response.status)}`);
  };
}
