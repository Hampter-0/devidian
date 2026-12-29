import type { AddPushDeviceInput, PushPage } from "@devidian/shared";
import { isAndroidApp } from "../../lib/android-app.js";
import { isAppleMobile, isInstalled } from "../../lib/install-app.js";
import { serviceWorkers } from "../../lib/service-worker.js";
import { getPush, removePushDevice, savePushDevice } from "./push.api.js";
import { browserDevice, clearInBrowser, forgetBrowser, listenInBrowser } from "./push-browser.js";

// Who wants push on this device, so it comes back after signing in again.
const WANTED_BY = "devidian-push";

export type PushSupport = "yes" | "install-first" | "blocked" | "no" | "no-firebase";
type PushKeys = Pick<PushPage, "publicKey" | "firebase">;

const inApp = () => import("./push-app.js");

export function pushSupport({ firebase }: Pick<PushPage, "firebase">): PushSupport {
  if (isAndroidApp()) {
    if (firebase) {
      return "yes";
    }
    return "no-firebase";
  }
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

async function mayPush(ask: boolean) {
  if (isAndroidApp()) {
    return (await inApp()).mayPushInApp(ask);
  }
  if (ask) {
    return (await Notification.requestPermission()) === "granted";
  }
  return Notification.permission === "granted";
}

async function thisDevice({ publicKey, firebase }: PushKeys): Promise<AddPushDeviceInput> {
  if (isAndroidApp() && firebase) {
    return (await inApp()).appDevice(firebase);
  }
  return browserDevice(publicKey);
}

async function register(userId: string, keys: PushKeys) {
  await savePushDevice(await thisDevice(keys));
  localStorage.setItem(WANTED_BY, userId);
}

// False when they don't allow it.
export async function turnOnPush(userId: string, keys: PushKeys) {
  if (!(await mayPush(true))) {
    return false;
  }
  await register(userId, keys);
  return true;
}

export async function turnOffPush() {
  localStorage.removeItem(WANTED_BY);
  await removePushDevice();
  if (isAndroidApp()) {
    await (await inApp()).forgetApp();
    return;
  }
  await forgetBrowser();
}

export async function renewPush(userId: string) {
  if (localStorage.getItem(WANTED_BY) !== userId) {
    return;
  }
  const page = await getPush();
  if (pushSupport(page) === "yes" && (await mayPush(false))) {
    await register(userId, page);
  }
}

// What is in the inbox doesn't have to stay on the screen of the device too.
export async function clearShown() {
  if (isAndroidApp()) {
    await (await inApp()).clearInApp();
    return;
  }
  await clearInBrowser();
}

// Tells what someone clicks on. Returns how to stop.
export async function listenToPush(open: (message: unknown) => void) {
  if (isAndroidApp()) {
    return (await inApp()).listenInApp(open);
  }
  return listenInBrowser(open);
}
