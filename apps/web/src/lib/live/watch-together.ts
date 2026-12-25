import { watchPlace } from "./live-connection.js";

const TOGETHER = 300;

// Calls back once others saved something there; a few changes shortly after another count as one.
export function watchTogether(place: string, onChanged: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = watchPlace(place, {
    onChanged: () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        onChanged();
      }, TOGETHER);
    },
  });
  return () => {
    clearTimeout(timer);
    stop();
  };
}
