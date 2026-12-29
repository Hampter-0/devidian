import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { androidBridge, isAndroidApp } from "./lib/android-app.js";
import { watchInstallOffer } from "./lib/install-app.js";
import { registerServiceWorker } from "./lib/service-worker.js";
import { createAppRouter } from "./router.js";
import "./styles/global.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Missing #root element in index.html");
}

watchInstallOffer();
registerServiceWorker();
if (isAndroidApp()) {
  void androidBridge().then(({ listenToBackButton }) => listenToBackButton());
}

const router = createAppRouter();

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
