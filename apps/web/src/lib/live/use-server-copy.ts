import { useState, type Dispatch, type SetStateAction } from "react";

// State that starts as what the server gave, and follows it when that is loaded again.
export function useServerCopy<T>(
  loaded: T,
  merge: (current: T, loaded: T) => T = (_, next) => next,
): [T, Dispatch<SetStateAction<T>>] {
  const [seen, setSeen] = useState(() => loaded);
  const [value, setValue] = useState(() => loaded);
  if (seen !== loaded) {
    setSeen(() => loaded);
    setValue((current) => merge(current, loaded));
  }
  return [value, setValue];
}
