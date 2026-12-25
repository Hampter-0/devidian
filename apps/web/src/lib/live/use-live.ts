import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { startLive, stopLive } from "./live-connection.js";
import { useLiveChanges } from "./use-live-changes.js";

// For as long as you are signed in; also follows projects, teams and people for the sidebar.
export function useLive() {
  const router = useRouter();
  useEffect(() => {
    startLive();
    return stopLive;
  }, []);
  useLiveChanges("workspace", () => void router.invalidate());
}
