import { useState } from "react";

function toggled(ids: string[], id: string) {
  if (ids.includes(id)) {
    return ids.filter((item) => item !== id);
  }
  return [...ids, id];
}

// Which tasks in the list show their subtasks underneath, and which one has its add line open.
// The list option sets whether tasks start open; `flipped` holds the ones toggled since.
export function useSubtaskRows(expandedByDefault = false) {
  const [flipped, setFlipped] = useState<string[]>([]);
  const [adding, setAdding] = useState<string | null>(null);

  function isExpanded(id: string) {
    return flipped.includes(id) !== expandedByDefault;
  }

  function open(id: string) {
    if (!isExpanded(id)) {
      setFlipped((current) => toggled(current, id));
    }
  }

  return {
    isExpanded,
    open,
    adding,
    toggle: (id: string) => {
      setFlipped((current) => toggled(current, id));
    },
    // Opens or closes the subtasks of all these tasks.
    setAll: (ids: string[], expanded: boolean) => {
      if (expanded === expandedByDefault) {
        setFlipped([]);
        return;
      }
      setFlipped(ids);
    },
    startAdding: (id: string) => {
      open(id);
      setAdding(id);
    },
    stopAdding: () => {
      setAdding(null);
    },
  };
}

export type SubtaskRows = ReturnType<typeof useSubtaskRows>;
