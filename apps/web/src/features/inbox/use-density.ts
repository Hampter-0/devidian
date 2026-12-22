import { useState } from "react";

export type Density = "detailed" | "compact";

const STORAGE_KEY = "devidian.inbox.density";

function read(): Density {
  if (localStorage.getItem(STORAGE_KEY) === "compact") {
    return "compact";
  }
  return "detailed";
}

export function useDensity() {
  const [density, setDensity] = useState(read);
  return {
    density,
    setDensity: (next: Density) => {
      setDensity(next);
      localStorage.setItem(STORAGE_KEY, next);
    },
  };
}
