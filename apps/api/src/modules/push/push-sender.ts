import type { AddPushDeviceInput, PushMessage } from "@devidian/shared";
import { sendNotification, WebPushError } from "web-push";
import type { Vapid } from "./vapid.js";

// "gone": the browser took its permission back, or was removed.
export type PushResult = "sent" | "gone";
export type SendPush = (device: AddPushDeviceInput, message: PushMessage) => Promise<PushResult>;

const DAY = 24 * 60 * 60;
const TIMEOUT = 10_000;
const GONE = [404, 410];

export function createSendPush(vapidDetails: Vapid): SendPush {
  return async (device, message) => {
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
  };
}
