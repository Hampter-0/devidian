import { lazy, Suspense, type ComponentProps } from "react";

const TaskDetails = lazy(() =>
  import("./TaskDetails.js").then((module) => ({ default: module.TaskDetails })),
);

// A task's details bring the text editor with them, so they load when a task first opens.
export function TaskPanel(props: ComponentProps<typeof TaskDetails>) {
  return (
    <Suspense fallback={null}>
      <TaskDetails {...props} />
    </Suspense>
  );
}
