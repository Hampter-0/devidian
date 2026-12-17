import { useEffect, type RefObject } from "react";

// A menu opened inside a panel takes the outside click for itself, so the panel stays open.
// This closes the panel too when the click lands outside every open menu and panel.
export function useCloseOnOutside(
  open: boolean,
  close: () => void,
  trigger: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element) || trigger.current?.contains(target)) {
        return;
      }
      if (!target.closest("[data-radix-popper-content-wrapper]")) {
        close();
      }
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [open, close, trigger]);
}
