import { useCallback, useState } from "react";

const MARGIN = 8;

// How far a panel has to move along one axis to be fully visible; its start wins when it can't.
export function shiftToFit(start: number, size: number, screen: number) {
  const latest = Math.max(MARGIN, screen - MARGIN - size);
  return Math.min(Math.max(start, MARGIN), latest) - start;
}

// A popover flips between above and below its button, but in a low window neither has room. Then
// it goes beside the button. One that grows while it is open slides back onto the screen instead,
// so it doesn't jump away from under the pointer.
export function useFitOnScreen() {
  const [beside, setBeside] = useState(false);

  const ref = useCallback((panel: HTMLElement | null) => {
    const box = panel?.parentElement;
    if (!panel || !box) {
      return;
    }
    let placed = false;

    function place(room: number, height: number) {
      placed = true;
      if (height > room) {
        setBeside(true);
      }
    }

    function fit() {
      if (!panel || !box) {
        return;
      }
      const room = Number.parseFloat(box.style.getPropertyValue("--radix-popper-available-height"));
      if (!placed && room > 0) {
        place(room, panel.offsetHeight);
      }
      const { left, top } = box.getBoundingClientRect();
      const x = shiftToFit(left, panel.offsetWidth, document.documentElement.clientWidth);
      const y = shiftToFit(top, panel.offsetHeight, window.innerHeight);
      panel.style.translate = `${String(Math.round(x))}px ${String(Math.round(y))}px`;
    }

    const resized = new ResizeObserver(fit);
    resized.observe(panel);
    // The box is moved through its style, on scrolling and when the window changes.
    const moved = new MutationObserver(fit);
    moved.observe(box, { attributes: true, attributeFilter: ["style"] });
    return () => {
      resized.disconnect();
      moved.disconnect();
      setBeside(false);
    };
  }, []);

  return { ref, beside };
}
