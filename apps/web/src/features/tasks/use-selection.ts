import { useEffect, useState } from "react";

// Tasks picked with Ctrl/Cmd-click; Escape lets go of them.
export function useSelection() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as Element;
      // Escape in a menu or a field closes that first.
      if (
        event.key === "Escape" &&
        !target.closest("input, textarea, [contenteditable=true], [role=menu], [role=dialog]")
      ) {
        setIds([]);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => {
      setIds((current) => {
        if (current.includes(id)) {
          return current.filter((item) => item !== id);
        }
        return [...current, id];
      });
    },
    clear: () => {
      setIds([]);
    },
  };
}

export type Selection = ReturnType<typeof useSelection>;
