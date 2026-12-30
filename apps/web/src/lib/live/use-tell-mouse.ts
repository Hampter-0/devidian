import type { LivePointer } from "@devidian/shared";
import { useEffect, useEffectEvent } from "react";
import { sendPointer } from "./live-connection.js";
import type { Spot } from "./page-spots.js";

const EVERY = 40;
const PASSIVE = { capture: true, passive: true };

// Tells the others where your mouse is, also while you drag something, scroll or zoom. `read`
// says what it points at.
export function useTellMouse(place: string | undefined, read: (spot: Spot) => LivePointer) {
  const readNow = useEffectEvent(read);
  useEffect(() => {
    if (!place) {
      return undefined;
    }
    const to = place;
    let mouse: Spot | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let told = "null";

    function tell(pointer: LivePointer) {
      const next = JSON.stringify(pointer);
      if (next !== told) {
        told = next;
        sendPointer(to, pointer);
      }
    }
    function look() {
      timer = undefined;
      if (mouse) {
        tell(readNow(mouse));
      }
    }
    function later() {
      timer ??= setTimeout(look, EVERY);
    }
    function move(event: MouseEvent) {
      if (event instanceof PointerEvent && event.pointerType !== "mouse") {
        return;
      }
      mouse = { x: event.clientX, y: event.clientY };
      later();
    }
    function leave() {
      mouse = undefined;
      tell(null);
    }

    const page = document.documentElement;
    document.addEventListener("pointermove", move, PASSIVE);
    document.addEventListener("dragover", move, PASSIVE);
    document.addEventListener("scroll", later, PASSIVE);
    document.addEventListener("wheel", later, PASSIVE);
    page.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move, PASSIVE);
      document.removeEventListener("dragover", move, PASSIVE);
      document.removeEventListener("scroll", later, PASSIVE);
      document.removeEventListener("wheel", later, PASSIVE);
      page.removeEventListener("pointerleave", leave);
      clearTimeout(timer);
      leave();
    };
  }, [place]);
}
