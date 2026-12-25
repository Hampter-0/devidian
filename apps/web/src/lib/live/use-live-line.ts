import { useSyncExternalStore } from "react";
import { liveId, onLiveState } from "./live-connection.js";

// The id of this page on the line to the server; undefined while it is down.
export function useLiveLine() {
  return useSyncExternalStore(onLiveState, liveId);
}
