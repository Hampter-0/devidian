import { useState } from "react";
import { z } from "zod";
import type { GraphOptions } from "./graph-model.js";

const KEY = "vault-graph";
const DEFAULTS: GraphOptions = { tags: false, missing: true, loose: true };
const stored = z
  .object({ tags: z.boolean(), missing: z.boolean(), loose: z.boolean() })
  .catch(DEFAULTS);

function read() {
  try {
    return stored.parse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return DEFAULTS;
  }
}

// What a graph shows; kept in this browser.
export function useGraphOptions() {
  const [options, setOptions] = useState(read);
  return {
    options,
    change: (next: Partial<GraphOptions>) => {
      const changed = { ...options, ...next };
      setOptions(changed);
      localStorage.setItem(KEY, JSON.stringify(changed));
    },
  };
}
