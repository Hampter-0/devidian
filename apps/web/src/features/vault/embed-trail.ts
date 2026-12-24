import type { Person } from "@devidian/shared";
import { createContext, useContext } from "react";

interface EmbedTrail {
  // The open note and the embeds around this one, from the outside in.
  ids: string[];
  people: Person[];
}

export const EmbedTrailContext = createContext<EmbedTrail>({ ids: [], people: [] });

export function useEmbedTrail() {
  return useContext(EmbedTrailContext);
}
