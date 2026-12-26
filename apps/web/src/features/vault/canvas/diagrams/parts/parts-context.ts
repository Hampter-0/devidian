import { createContext } from "react";
import type { PartsState } from "./use-parts.js";

export const PartsContext = createContext<PartsState | null>(null);
