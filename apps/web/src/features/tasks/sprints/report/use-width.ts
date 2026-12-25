import { useEffect, useRef, useState } from "react";

const UNKNOWN = 640;

// How wide an element is, so what is drawn in it keeps its own size.
export function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(UNKNOWN);
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(240, entry?.contentRect.width ?? UNKNOWN));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return { ref, width };
}
