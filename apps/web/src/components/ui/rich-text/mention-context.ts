import { createContext, type ReactNode } from "react";

// A task or note that an @ can turn into.
export interface FoundMention {
  id: string;
  kind: "task" | "note";
  label: string;
  // Where it is.
  detail: string;
  // The number of a task, such as DEV-12.
  reference?: string;
  // Of a note.
  href?: string;
  vaultId?: string;
}

interface Mentions {
  // Left out for who can't search.
  find?: (query: string) => Promise<FoundMention[]>;
  // Who someone is; nothing for people who left.
  card?: (personId: string) => ReactNode;
}

export const MentionsContext = createContext<Mentions>({});
