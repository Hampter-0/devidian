import { useState } from "react";

// Which tasks in the list show their subtasks underneath, and which one has its add line open.
export function useSubtaskRows() {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [adding, setAdding] = useState<string | null>(null);

  function open(id: string) {
    setExpanded((current) => [...current.filter((item) => item !== id), id]);
  }

  return {
    isExpanded: (id: string) => expanded.includes(id),
    open,
    adding,
    toggle: (id: string) => {
      if (expanded.includes(id)) {
        setExpanded((current) => current.filter((item) => item !== id));
        return;
      }
      open(id);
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
