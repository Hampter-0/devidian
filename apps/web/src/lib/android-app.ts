import { apiFetch } from "./api.js";

// What Capacitor puts on the page inside the Android app, before anything else runs.
export const isAndroidApp = () => "androidBridge" in window;

// The rest is only loaded inside the app.
export const androidBridge = () => import("./android-bridge.js");

// Back to the first screen of the app, which asks for the address of a server.
export async function leaveServer() {
  const { devidian } = await androidBridge();
  try {
    await apiFetch("/api/auth/sign-out", "POST", {});
  } finally {
    await devidian.leaveServer();
  }
}
