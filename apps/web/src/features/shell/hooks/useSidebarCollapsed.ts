import { useEffect, useState } from "react";

const STORAGE_KEY = "devidian.sidebar.collapsed";

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === "true");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(collapsed));
  }, [collapsed]);

  function toggle() {
    setCollapsed((current) => !current);
  }

  return { collapsed, toggle };
}
