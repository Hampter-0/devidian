import { useRef, useState, type KeyboardEvent } from "react";
import { useCloseOnOutside } from "../../../components/ui/use-close-on-outside.js";

// A board card's edit mode: it ends on Escape or a click outside the card and its menus.
export function useCardEditing() {
  const [editing, setEditing] = useState(false);
  const card = useRef<HTMLLIElement>(null);
  function stop() {
    setEditing(false);
  }
  useCloseOnOutside(editing, stop, card);
  return {
    editing,
    card,
    start: () => {
      setEditing(true);
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (editing && event.key === "Escape") {
        stop();
      }
    },
  };
}
