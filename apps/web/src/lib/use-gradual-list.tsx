import { useState } from "react";
import { MoreItems } from "../components/ui/MoreItems.js";

const STEP = 50;

interface GradualOptions {
  as?: "li" | "div";
  itemHeight?: number;
  // Leaves nothing out.
  all?: boolean;
}

// Draws a long list bit by bit: `more` goes after the last item and brings in the next ones when
// you scroll near it.
export function useGradualList<T>(items: T[], options: GradualOptions = {}) {
  const { as, itemHeight = 0, all = false } = options;
  const [limit, setLimit] = useState(STEP);
  if (all && items.length > limit) {
    // They stay when it is over, so nothing jumps.
    setLimit(items.length);
  }
  if (all || items.length <= limit) {
    return { shown: items, more: null };
  }
  const more = (
    <MoreItems
      // A new one each time, as one that stays near doesn't tell so again.
      key={limit}
      as={as}
      height={Math.max(1, (items.length - limit) * itemHeight)}
      onNear={() => {
        setLimit(limit + STEP);
      }}
    />
  );
  return { shown: items.slice(0, limit), more };
}
