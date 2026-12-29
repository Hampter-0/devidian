import { addPushDeviceSchema } from "@devidian/shared";
import { serviceWorkers } from "../../lib/service-worker.js";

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

export async function browserDevice(publicKey: string) {
  const subscription = await subscribe(publicKey);
  return addPushDeviceSchema.parse(subscription.toJSON());
}

export async function forgetBrowser() {
  const registration = await serviceWorkers()?.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe();
}

export async function clearInBrowser() {
  const registration = await serviceWorkers()?.getRegistration();
  for (const notification of (await registration?.getNotifications()) ?? []) {
    notification.close();
  }
}

export function listenInBrowser(open: (message: unknown) => void) {
  const workers = serviceWorkers();
  const listener = ({ data }: MessageEvent) => {
    open(data);
  };
  workers?.addEventListener("message", listener);
  return () => {
    workers?.removeEventListener("message", listener);
  };
}
