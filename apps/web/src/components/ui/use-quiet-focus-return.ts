import { useRef } from "react";

// Menus give focus back to their button when they close, which shows its focus ring.
// That helps after Escape or Enter, but after a mouse click it only looks like a stray border.
export function useQuietFocusReturn() {
  const byPointer = useRef(false);
  return {
    onPointerDown: () => {
      byPointer.current = true;
    },
    onPointerDownOutside: () => {
      byPointer.current = true;
    },
    onKeyDown: () => {
      byPointer.current = false;
    },
    onCloseAutoFocus: (event: Event) => {
      if (byPointer.current) {
        event.preventDefault();
      }
      byPointer.current = false;
    },
  };
}
