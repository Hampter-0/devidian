import { createContext, type ReactNode } from "react";

export interface EmbedProps {
  title: string;
  // Only the part under this heading; empty for the whole note.
  heading: string;
  // Left out for a text that is only read.
  onHeading?: (heading: string) => void;
  onRemove?: () => void;
}

// Shows the notes that are embedded in a text. Without it their names show.
export const EmbedContext = createContext<((props: EmbedProps) => ReactNode) | undefined>(
  undefined,
);
