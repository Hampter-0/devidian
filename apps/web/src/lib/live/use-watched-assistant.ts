import { useSyncExternalStore } from "react";
import { followedNow, onFollowed } from "./attention.js";
import { useLiveLine } from "./use-live-line.js";
import { useVisitors } from "./use-visitors.js";

export const useFollowed = () => useSyncExternalStore(onFollowed, followedNow);

// The assistant to go along with here: the one you follow, or else your own.
export function useWatchedAssistant(place: string | undefined) {
  const visitors = useVisitors(place);
  const line = useLiveLine();
  const followed = useFollowed();
  const me = visitors.find(({ id }) => id === line)?.person.id;
  const assistants = visitors.filter(({ assistant }) => assistant);
  return (
    assistants.find(({ id }) => id === followed) ??
    assistants.find(({ person }) => person.id === me)
  );
}
