import { addPushDeviceSchema } from "@devidian/shared";
import { isAppleMobile, isInstalled } from "../../lib/install-app.js";
import { serviceWorkers } from "../../lib/service-worker.js";
import { getPush, removePushDevice, savePushDevice } from "./push.api.js";

// Who wants push in this browser, so it comes back after signing in again.
const WANTED_BY = "devidian-push";

export type PushSupport = "yes" | "install-first" | "blocked" | "no";

export function pushSupport(): PushSupport {
  // On iPhones and iPads only an app on the home screen can have it.
  if (isAppleMobile() && !isInstalled()) {
    return "install-first";
  }
  if (!serviceWorkers() || !("PushManager" in window) || !("Notification" in window)) {
    return "no";
  }
  if (Notification.permission === "denied") {
    return "blocked";
  }
  return "yes";
}

function sameKey(subscription: PushSubscription, publicKey: string) {
  const key = subscription.options.applicationServerKey;
  if (!key) {
    return false;
  }
  const text = btoa(String.fromCharCode(...new Uint8Array(key)));
  return text.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "") === publicKey;
}

async function subscribe(publicKey: string) {
  const registration = await serviceWorkers()?.ready;
  if (!registration) {
    throw new Error("There is no service worker");
  }
  const current = await registration.pushManager.getSubscription();
  if (current && sameKey(current, publicKey)) {
    return current;
  }
  // From before the server got another secret.
  await current?.unsubscribe();
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
}

async function register(userId: string, publicKey: string) {
  const subscription = await subscribe(publicKey);
  await savePushDevice(addPushDeviceSchema.parse(subscription.toJSON()));
  localStorage.setItem(WANTED_BY, userId);
}

// False when they don't allow it.
export async function turnOnPush(userId: string, publicKey: string) {
  if ((await Notification.requestPermission()) !== "granted") {
    return false;
  }
  await register(userId, publicKey);
  return true;
}

export async function turnOffPush() {
  localStorage.removeItem(WANTED_BY);
  await removePushDevice();
  const registration = await serviceWorkers()?.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe();
}

export async function renewPush(userId: string) {
  const wanted = localStorage.getItem(WANTED_BY) === userId && pushSupport() === "yes";
  if (wanted && Notification.permission === "granted") {
    await register(userId, (await getPush()).publicKey);
  }
}
