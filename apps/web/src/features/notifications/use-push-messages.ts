import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { z } from "zod";
import { serviceWorkers } from "../../lib/service-worker.js";
import { renewPush } from "./push-device.js";

const openSchema = z.object({ type: z.literal("open"), path: z.string().startsWith("/") });

// What is in the inbox doesn't have to stay on the screen of the device too.
async function clearShown() {
  if (document.visibilityState !== "visible") {
    return;
  }
  const registration = await serviceWorkers()?.getRegistration();
  for (const notification of (await registration?.getNotifications()) ?? []) {
    notification.close();
  }
}

// Keeps push working in this browser, and opens what someone clicks on.
export function usePushMessages(userId: string) {
  const router = useRouter();

  useEffect(() => {
    renewPush(userId).catch(() => {
      // The next visit tries again.
    });
  }, [userId]);

  useEffect(() => {
    const workers = serviceWorkers();
    if (!workers) {
      return;
    }
    const open = (event: MessageEvent) => {
      const message = openSchema.safeParse(event.data);
      if (message.success) {
        router.history.push(message.data.path);
      }
    };
    const clear = () => void clearShown();
    clear();
    workers.addEventListener("message", open);
    document.addEventListener("visibilitychange", clear);
    return () => {
      workers.removeEventListener("message", open);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [router]);
}
