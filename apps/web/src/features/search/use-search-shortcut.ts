import { useEffect, useState } from "react";

// Whether the search is open; Ctrl+K, or Cmd+K, opens and closes it from anywhere.
export function useSearchShortcut() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const held = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
      if (!held || event.key.toLowerCase() !== "k") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        setOpen((before) => !before);
      }
    }
    // Before a text editor can use the keys.
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);
  return { open, setOpen };
}
