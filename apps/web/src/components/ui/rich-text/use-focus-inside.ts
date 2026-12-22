import { useEffect, useRef, useState } from "react";

// Whether something in a box, or in a menu it opened, has the focus.
export function useFocusInside(onLeave?: () => void) {
  const [inside, setInside] = useState(false);
  const leaving = useRef<number>(undefined);
  const leave = useRef(onLeave);
  useEffect(() => {
    leave.current = onLeave;
  });
  const wasInside = useRef(false);
  useEffect(
    () => () => {
      window.clearTimeout(leaving.current);
      // Closing the box while writing in it is leaving it too.
      if (wasInside.current) {
        leave.current?.();
      }
    },
    [],
  );

  return {
    inside,
    handlers: {
      onFocus: () => {
        window.clearTimeout(leaving.current);
        wasInside.current = true;
        setInside(true);
      },
      // The focus is nowhere for a moment while it moves between the text and a menu.
      onBlur: () => {
        window.clearTimeout(leaving.current);
        leaving.current = window.setTimeout(() => {
          wasInside.current = false;
          setInside(false);
          leave.current?.();
        }, 100);
      },
    },
  };
}
