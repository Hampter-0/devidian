import { useEffect, useEffectEvent } from "react";
import { followedNow, isBusy } from "./attention.js";

const LOOK_AGAIN = 500;

// Does something once for every new key, as soon as you aren't busy yourself.
export function useWhenFree(key: string | undefined, act: () => void) {
  const run = useEffectEvent(act);
  useEffect(() => {
    if (key === undefined) {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout>;
    function look() {
      if (isBusy() && !followedNow()) {
        timer = setTimeout(look, LOOK_AGAIN);
        return;
      }
      run();
    }
    timer = setTimeout(look);
    return () => {
      clearTimeout(timer);
    };
  }, [key]);
}
