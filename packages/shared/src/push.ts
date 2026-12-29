import { z } from "zod";

// The push services of the browsers. The server sends to an address a browser gave it, so
// anything else could make it knock on doors inside its own network.
const PUSH_SERVICE =
  /^https:\/\/([\w-]+\.)*(fcm\.googleapis|push\.services\.mozilla|notify\.windows|push\.apple)\.com\//;

const base64Url = z.string().regex(/^[\w-]+={0,2}$/);

export const addPushDeviceSchema = z.object({
  endpoint: z.url().max(2000).regex(PUSH_SERVICE, "This browser uses an unknown push service"),
  keys: z.object({ p256dh: base64Url.max(120), auth: base64Url.max(60) }),
});

const pushDeviceSchema = z.object({
  id: z.string(),
  // The browser and system, such as "Chrome on Android".
  device: z.string(),
  mobile: z.boolean(),
  // The one that asks.
  current: z.boolean(),
});

export const pushPageSchema = z.object({
  // A browser only takes messages that are signed with the other half of this key.
  publicKey: z.string(),
  devices: z.array(pushDeviceSchema),
});

// What the service worker gets.
export interface PushMessage {
  title: string;
  body: string;
  // Within the app.
  path: string;
  // A newer message about the same thing takes the place of the older one.
  tag: string;
}

export type AddPushDeviceInput = z.infer<typeof addPushDeviceSchema>;
export type PushDevice = z.infer<typeof pushDeviceSchema>;
export type PushPage = z.infer<typeof pushPageSchema>;
