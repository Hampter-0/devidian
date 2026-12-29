import { useSyncExternalStore } from "react";

// Not in the types of the DOM, as only some browsers have it.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let offer: InstallPromptEvent | undefined;
const listeners = new Set<() => void>();

function setOffer(next: InstallPromptEvent | undefined) {
  offer = next;
  for (const listener of listeners) {
    listener();
  }
}

// The browser offers it once, soon after the page opened, so this starts before the app does.
export function watchInstallOffer() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setOffer(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => {
    setOffer(undefined);
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Undefined when the browser can't install the app, or did already.
export function useInstallOffer() {
  const event = useSyncExternalStore(subscribe, () => offer);
  return (
    event &&
    (async () => {
      await event.prompt();
      setOffer(undefined);
    })
  );
}

export const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches;

// iPads say they are a Mac, but have a touch screen.
export function isAppleMobile() {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
}
