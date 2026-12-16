// Shared by the header and every row, so the columns and their dividers line up.
// Phones leave out the assignee column, which is in the task's panel, and the empty one on the right.
export const taskColumns =
  "grid grid-cols-[minmax(0,1fr)_6rem] md:grid-cols-[minmax(0,1fr)_9rem_8rem_4rem] divide-x divide-border border-b border-border";
