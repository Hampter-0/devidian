import { useState } from "react";
import { LOOSE_ID } from "./folding.js";
import { firstAddTarget } from "./task-order.js";
import type { TaskView } from "./use-task-view.js";

// Which column of the board a new card is being typed in.
export function useAddingCard({ groups, canAdd, context }: TaskView) {
  const [adding, setAdding] = useState<{ sectionId: string | null } | null>(null);

  function start(sectionId: string | null) {
    context.folding.open(sectionId ?? LOOSE_ID);
    setAdding({ sectionId });
  }

  return {
    isIn: (sectionId: string | null) => canAdd && adding?.sectionId === sectionId,
    start,
    startFirst: () => {
      start(firstAddTarget(groups, context.myTasks));
    },
    stop: () => {
      setAdding(null);
    },
  };
}

export type AddingCard = ReturnType<typeof useAddingCard>;
