import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { z } from "zod";
import { clearShown, listenToPush, renewPush } from "./push-device.js";

const openSchema = z.object({ type: z.literal("open"), path: z.string().startsWith("/") });

// Keeps push working on this device, and opens what someone clicks on.
export function usePushMessages(userId: string) {
  const router = useRouter();

  useEffect(() => {
    renewPush(userId).catch(() => {
      // The next visit tries again.
    });
  }, [userId]);

  useEffect(() => {
    const clear = () => {
      if (document.visibilityState === "visible") {
        void clearShown();
      }
    };
    clear();
    document.addEventListener("visibilitychange", clear);
    const listening = listenToPush((data) => {
      const message = openSchema.safeParse(data);
      if (message.success) {
        router.history.push(message.data.path);
      }
    });
    return () => {
      document.removeEventListener("visibilitychange", clear);
      void listening.then((stop) => {
        stop();
      });
    };
  }, [router]);
}
