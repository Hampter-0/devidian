import type { TaskListContextValue } from "../task-list-context.js";

// Shared by the header and every row, so the columns and their dividers line up.
// Narrow screens leave out columns that are also in the task's panel: phones the assignees and the
// empty one on the right, smaller laptops the priority.
export const taskColumns =
  "grid grid-cols-[minmax(0,1fr)_6rem] md:grid-cols-[minmax(0,1fr)_9rem_8rem_4rem] xl:grid-cols-[minmax(0,1fr)_9rem_8rem_8rem_4rem] divide-x divide-border border-b border-border";

// My tasks adds the project and who can see the task; the visibility only fits on wide screens.
const myTaskColumns =
  "grid grid-cols-[minmax(0,1fr)_6rem] md:grid-cols-[minmax(0,1fr)_9rem_8rem_10rem_4rem] xl:grid-cols-[minmax(0,1fr)_9rem_8rem_8rem_10rem_9rem_4rem] divide-x divide-border border-b border-border";

export function columnsFor({ myTasks }: Pick<TaskListContextValue, "myTasks">) {
  if (myTasks) {
    return myTaskColumns;
  }
  return taskColumns;
}
