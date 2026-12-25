import { useEffect, useEffectEvent } from "react";
import { watchTogether } from "./watch-together.js";

// Calls back when others saved something there.
export function useLiveChanges(place: string, onChanged: () => void) {
  const changed = useEffectEvent(onChanged);
  useEffect(
    () =>
      watchTogether(place, () => {
        changed();
      }),
    [place],
  );
}
