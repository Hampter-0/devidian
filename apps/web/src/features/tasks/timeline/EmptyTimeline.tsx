function messageFor(hasTasks: boolean) {
  if (hasTasks) {
    return { title: "No tasks to show", hint: "None of the tasks fit the filter." };
  }
  return { title: "No tasks yet", hint: "Add a task and pick its days to see it here." };
}

// Lies over the days instead of between them, so it stays in view when they scroll.
export function EmptyTimeline({ hasTasks }: { hasTasks: boolean }) {
  const { title, hint } = messageFor(hasTasks);
  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 left-36 flex flex-col items-center justify-center gap-1 px-6 text-center md:left-64">
      <p className="font-medium">{title}</p>
      <p className="text-sm text-text-muted">{hint}</p>
    </div>
  );
}
