import { useEffect, useEffectEvent, useRef } from "react";

interface MoreItemsProps {
  as?: "li" | "div";
  // As tall as the items that aren't there yet, so the scrollbar is right.
  height?: number;
  onNear: () => void;
}

// Room around the screen only counts for the box that scrolls.
function scrollerOf(element: Element) {
  let parent = element.parentElement;
  while (parent && !/auto|scroll/.test(getComputedStyle(parent).overflowY)) {
    parent = parent.parentElement;
  }
  return parent;
}

// The end of a long list that isn't drawn completely; tells when it gets near the screen.
export function MoreItems({ as: Element = "li", height = 1, onNear }: MoreItemsProps) {
  const ref = useRef<HTMLLIElement & HTMLDivElement>(null);
  const near = useEffectEvent(onNear);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          near();
        }
      },
      { root: scrollerOf(element), rootMargin: "1000px 0px" },
    );
    watcher.observe(element);
    return () => {
      watcher.disconnect();
    };
  }, []);

  return <Element ref={ref} aria-hidden className="shrink-0" style={{ height }} />;
}
