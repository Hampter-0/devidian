import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("focus", listener);
  window.addEventListener("blur", listener);
  return () => {
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("focus", listener);
    window.removeEventListener("blur", listener);
  };
}

const isLooking = () => document.visibilityState === "visible" && document.hasFocus();

// Whether someone is there: the page is in front and has the keyboard.
export function useLooking() {
  return useSyncExternalStore(subscribe, isLooking);
}
