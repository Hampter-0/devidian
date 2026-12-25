import { useEffect, useLayoutEffect, useRef, useState } from "react";

const NEAR = 60;

interface ListEnds {
  first: string | undefined;
  last: string | undefined;
  // How many you added yourself; each one brings you back to the end.
  sent: number;
}

// Keeps a list that grows at its end in view there, and in place when something is put on top.
export function useStickToEnd({ first, last, sent }: ListEnds) {
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const sticks = useRef(true);
  const before = useRef({ first, sent, height: 0 });
  const seen = useRef({ top: 0, height: 0 });
  const [atEnd, setAtEnd] = useState(true);

  function stick(on: boolean) {
    sticks.current = on;
    setAtEnd(on);
  }

  function toEnd() {
    const list = box.current;
    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }

  useLayoutEffect(() => {
    const list = box.current;
    if (!list) {
      return;
    }
    const known = before.current;
    if (known.sent !== sent) {
      sticks.current = true;
    }
    if (sticks.current) {
      list.scrollTop = list.scrollHeight;
    } else if (known.first !== first) {
      list.scrollTop += list.scrollHeight - known.height;
    }
    before.current = { first, sent, height: list.scrollHeight };
  }, [first, last, sent]);

  // Images take their room later, and the field under the list grows while you write.
  useEffect(() => {
    if (!content.current || !box.current || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      if (sticks.current) {
        toEnd();
      }
    });
    observer.observe(content.current);
    observer.observe(box.current);
    return () => {
      observer.disconnect();
    };
  }, []);

  return {
    box,
    content,
    atEnd,
    toEnd: () => {
      stick(true);
      toEnd();
    },
    // For when something else in the list has to be in view.
    letGo: () => {
      stick(false);
    },
    onScroll: () => {
      const list = box.current;
      if (!list) {
        return;
      }
      const { scrollTop: top, scrollHeight: height, clientHeight } = list;
      // When the list itself changed, the browser moved it and not the reader.
      const movedUp = top < seen.current.top && height === seen.current.height;
      seen.current = { top, height };
      if (height - top - clientHeight < NEAR) {
        stick(true);
        return;
      }
      if (movedUp) {
        stick(false);
      }
    },
  };
}
