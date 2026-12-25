import type { Person, StickyBoard, StickySection } from "@devidian/shared";
import { createContext, useContext } from "react";

type Size = Pick<StickySection, "x" | "y" | "width" | "height">;

export interface BoardContextValue {
  projectKey: string;
  board: StickyBoard;
  // Who else is typing, by the note they do it in.
  typing: Map<string, Person[]>;
  editing: string | undefined;
  // While someone types.
  onText: (id: string, text: string) => void;
  onTextDone: (id: string, before: string, text: string, alone: boolean) => void;
  onRename: (id: string, name: string) => void;
  onResize: (id: string, size: Size) => void;
  onResizeEnd: (id: string, size: Size) => void;
  onMakeTasks: (noteIds: string[], actions: boolean) => void;
}

export const BoardContext = createContext<BoardContextValue | undefined>(undefined);

export function useBoardContext() {
  const context = useContext(BoardContext);
  if (!context) {
    throw new Error("This only works on a sticky board");
  }
  return context;
}
