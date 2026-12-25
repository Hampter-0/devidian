import { useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef } from "react";
import { watchTogether } from "./watch-together.js";

// Loads the open page again when others change something there; its layout stays as it is.
// While the page itself is saving it waits, as it would load what was there before.
export function useLiveReload(place: string, busy = false) {
  const router = useRouter();
  const behind = useRef(false);

  const noteLoaded = useEffectEvent(() => {
    behind.current = busy;
  });
  const reload = useEffectEvent(async () => {
    if (busy) {
      behind.current = true;
      return;
    }
    const page = router.state.matches.at(-1)?.id;
    await router.invalidate({ filter: ({ id }) => id === page });
    noteLoaded();
  });

  useEffect(() => watchTogether(place, () => void reload()), [place]);
  useEffect(() => {
    if (!busy && behind.current) {
      behind.current = false;
      void reload();
    }
  }, [busy]);
}
