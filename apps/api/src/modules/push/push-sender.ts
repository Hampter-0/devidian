import type { AddPushDeviceInput, BrowserDevice, PushMessage } from "@devidian/shared";
import { sendNotification, WebPushError } from "web-push";
import type { Env } from "../../config/env.js";
import { createSendToApp } from "./firebase-sender.js";
import { createVapid, type Vapid } from "./vapid.js";

// "gone": the browser took its permission back, or the app was removed.
export type PushResult = "sent" | "gone";
export type SendPush = (device: AddPushDeviceInput, message: PushMessage) => Promise<PushResult>;

const DAY = 24 * 60 * 60;
const TIMEOUT = 10_000;
const GONE = [404, 410];

async function sendToBrowser(vapidDetails: Vapid, device: BrowserDevice, message: PushMessage) {
  try {
    await sendNotification(device, JSON.stringify(message), {
      vapidDetails,
      TTL: DAY,
      urgency: "high",
      timeout: TIMEOUT,
    });
    return "sent";
  } catch (error) {
    if (error instanceof WebPushError && GONE.includes(error.statusCode)) {
      return "gone";
    }
    throw error;
  }
}

export function createSendPush(env: Env): SendPush {
  const vapid = createVapid(env);
  const sendToApp = env.FIREBASE_SERVICE_ACCOUNT && createSendToApp(env.FIREBASE_SERVICE_ACCOUNT);

  return async (device, message) => {
    if ("endpoint" in device) {
      return sendToBrowser(vapid, device, message);
    }
    // From when the server still had Firebase.
    if (!sendToApp) {
      return "gone";
    }
    return sendToApp(device, message);
  };
}
