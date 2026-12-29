import type { PluginListenerHandle } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import type { AppDevice, FirebaseApp } from "@devidian/shared";
import { z } from "zod";
import { devidian } from "../../lib/android-bridge.js";

// Push in the Android app, where the messages come through Firebase.
const dataSchema = z.object({ path: z.string(), tag: z.string() });

export async function mayPushInApp(ask: boolean) {
  if (ask) {
    return (await PushNotifications.requestPermissions()).receive === "granted";
  }
  return (await PushNotifications.checkPermissions()).receive === "granted";
}

export async function appDevice(firebase: FirebaseApp): Promise<AppDevice> {
  await devidian.useFirebase(firebase);
  let listeners: PluginListenerHandle[] = [];
  const token = new Promise<string>((resolve, reject) => {
    void Promise.all([
      PushNotifications.addListener("registration", ({ value }) => {
        resolve(value);
      }),
      PushNotifications.addListener("registrationError", ({ error }) => {
        reject(new Error(error));
      }),
    ]).then((added) => {
      listeners = added;
      return PushNotifications.register();
    }, reject);
  });
  try {
    return { token: await token };
  } finally {
    await Promise.all(listeners.map((listener) => listener.remove()));
  }
}

export const forgetApp = () => PushNotifications.unregister();

export const clearInApp = () => PushNotifications.removeAllDeliveredNotifications();

export function listenInApp(open: (message: unknown) => void) {
  const listeners = [
    PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
      const data = dataSchema.safeParse(notification.data);
      if (data.success) {
        open({ type: "open", path: data.data.path });
      }
    }),
    // Who is looking at the app sees the rest there.
    PushNotifications.addListener("pushNotificationReceived", ({ title, body, data }) => {
      if (dataSchema.safeParse(data).data?.tag === "test") {
        void devidian.showNotification({ title: title ?? "", body: body ?? "" });
      }
    }),
  ];
  return () => {
    for (const listener of listeners) {
      void listener.then(({ remove }) => remove());
    }
  };
}
