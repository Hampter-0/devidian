import type { LivePointer } from "@devidian/shared";
import { useEffect, type RefObject } from "react";
import { sendPointer } from "./live-connection.js";
import { pointerAt, type Spot } from "./task-spots.js";

const EVERY = 40;

// Tells the others which task you point at, also while you drag one or scroll.
export function useTellTaskPointer(place: string, area: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let mouse: Spot | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let told = "null";

    function tell(pointer: LivePointer) {
      const next = JSON.stringify(pointer);
      if (next !== told) {
        told = next;
        sendPointer(place, pointer);
      }
    }
    function look() {
      timer = undefined;
      if (mouse && area.current) {
        tell(pointerAt(area.current, mouse));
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
    document.addEventListener("pointermove", move);
    document.addEventListener("dragover", move);
    document.addEventListener("scroll", later, { capture: true, passive: true });
    page.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("dragover", move);
      document.removeEventListener("scroll", later, { capture: true });
      page.removeEventListener("pointerleave", leave);
      clearTimeout(timer);
      leave();
    };
  }, [place, area]);
}
