import { createContext, useContext } from "react";
import type { PullPlace } from "./pulls.api.js";

interface OpenPull {
  place: PullPlace;
  // Reads it again after something was done.
  reload: () => Promise<void>;
}

export const PullContext = createContext<OpenPull | null>(null);

export function useOpenPull() {
  const open = useContext(PullContext);
  if (!open) {
    throw new Error("This belongs inside a pull request");
  }
  return open;
}
