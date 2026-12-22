import { useRef } from "react";

// A menu holds on to the focus until it is gone. What someone picks runs after that, so a field
// it opens can take the focus.
export function usePickAfterClose(onCloseAutoFocus?: (event: Event) => void) {
  const picked = useRef<() => void>(undefined);
  return {
    pick: (action?: () => void) => {
      picked.current = action;
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      const action = picked.current;
      picked.current = undefined;
      if (action) {
        setTimeout(action);
      }
    },
  };
}
