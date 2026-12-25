import { useEffect, useState, useSyncExternalStore } from "react";
import { createSharedDoc } from "./shared-doc.js";

// Undefined until it is clear whether others have it open.
export function useSharedDoc(options: Parameters<typeof createSharedDoc>[0]) {
  const [shared] = useState(() => createSharedDoc(options));
  useEffect(() => {
    shared.open();
    return shared.close;
  }, [shared]);
  return useSyncExternalStore(shared.subscribe, shared.get);
}
