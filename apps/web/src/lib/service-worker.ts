import { isAndroidApp } from "./android-app.js";

// Undefined where a browser has none, such as on plain http.
export function serviceWorkers(): ServiceWorkerContainer | undefined {
  if ("serviceWorker" in navigator) {
    return navigator.serviceWorker;
  }
  return undefined;
}

export function registerServiceWorker() {
  // The app has a page of its own for when there is no connection.
  if (isAndroidApp()) {
    return;
  }
  serviceWorkers()
    ?.register("/sw.js")
    .catch(() => {
      // The app works without it, only not offline and without push.
    });
}
