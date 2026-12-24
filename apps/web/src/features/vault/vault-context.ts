import { createContext, useContext } from "react";
import type { TagFilter } from "./use-tag-filter.js";
import type { TreeDrag } from "./use-tree-drag.js";
import type { VaultState } from "./use-vault.js";

interface VaultContextValue extends VaultState {
  drag: TreeDrag;
  filter: TagFilter;
  // Of the whole vault, or around the note with this id.
  showGraph: (around: string) => Promise<void>;
}

export const VaultContext = createContext<VaultContextValue | null>(null);

export function useVaultContext() {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error("A vault's parts need the vault around them");
  }
  return context;
}
