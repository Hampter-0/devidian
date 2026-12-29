import { App } from "@capacitor/app";
import { registerPlugin } from "@capacitor/core";
import type { FirebaseApp } from "@devidian/shared";

// See DevidianPlugin.java in apps/mobile.
interface DevidianPlugin {
  leaveServer: () => Promise<void>;
  useFirebase: (project: FirebaseApp) => Promise<void>;
  showNotification: (text: { title: string; body: string }) => Promise<void>;
  // The data is in base64. Not saved when they change their mind.
  saveFile: (file: { name: string; type: string; data: string }) => Promise<{ saved: boolean }>;
}

export const devidian = registerPlugin<DevidianPlugin>("Devidian");

const LAYERS = "[role=dialog], [role=alertdialog], [role=menu], [role=listbox]";

// The back button closes what is open first, then goes back, and leaves the app at the end.
export async function listenToBackButton() {
  await App.addListener("backButton", ({ canGoBack }) => {
    if (document.querySelector(LAYERS)) {
      const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
      (document.activeElement ?? document.body).dispatchEvent(escape);
      return;
    }
    if (canGoBack) {
      window.history.back();
      return;
    }
    void App.minimizeApp();
  });
}
