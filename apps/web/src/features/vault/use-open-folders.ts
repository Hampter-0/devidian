import { useState } from "react";
import { z } from "zod";

const storedIds = z.array(z.string()).catch([]);

function keyOf(base: string) {
  return `vault-folders:${base}`;
}

function read(base: string) {
  try {
    return storedIds.parse(JSON.parse(localStorage.getItem(keyOf(base)) ?? "[]"));
  } catch {
    return [];
  }
}

// Which folders are open; kept in this browser. The ones around the open note start open.
export function useOpenFolders(base: string, around: string[]) {
  const [ids, setIds] = useState(() => [...new Set([...read(base), ...around])]);

  function store(next: string[]) {
    setIds(next);
    localStorage.setItem(keyOf(base), JSON.stringify(next));
  }

  return {
    isOpen: (id: string) => ids.includes(id),
    toggle: (id: string) => {
      if (ids.includes(id)) {
        store(ids.filter((item) => item !== id));
        return;
      }
      store([...ids, id]);
    },
    open: (more: string[]) => {
      store([...new Set([...ids, ...more])]);
    },
  };
}
